import json, time
from datetime import datetime, timezone
from pathlib import Path
import cv2, numpy as np
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import db, screening, purification, model, robustness

app = FastAPI(title="MedGuard – Medical AI Adversarial Defense Prototype (academic)")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"], allow_methods=["*"], allow_headers=["*"])
db.init()
LAYERS = ["Screening", "Purification", "Robust Model", "Guardrails", "Monitoring & Governance"]

def decode(name, data):
    if Path(name or "").suffix.lower() not in {".png", ".jpg", ".jpeg"}: raise HTTPException(400, "Unsupported file type. Upload PNG, JPG or JPEG.")
    if len(data) > 10 * 1024 * 1024: raise HTTPException(400, "File is larger than 10 MB.")
    img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if img is None: raise HTTPException(400, "The file could not be decoded as an image.")
    if min(img.shape[:2]) < 32: raise HTTPException(400, "Image is too small (minimum 32×32 pixels).")
    if max(img.shape[:2]) > 2048:
        s = 2048 / max(img.shape[:2]); img = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    return img

@app.post("/api/analyze")
async def analyze(file: UploadFile = File(...), mode: str = Form("full"), method: str = Form("median")):
    if mode not in ("screen", "purify", "full"): raise HTTPException(400, "mode must be screen, purify or full")
    if mode != "screen" and method not in purification.METHODS: raise HTTPException(400, "Unknown purification method")
    img = decode(file.filename, await file.read())
    t0 = time.perf_counter(); L = []; warn = []
    s = screening.screen(img)
    L.append({"n": 1, "name": LAYERS[0], "status": "pass" if s["risk"] == "Low Risk" else "warn", "detail": f"Anomaly score {s['score']} ({s['risk']})"})
    pur = out = pred = stab = None
    if mode != "screen":
        out, pur = purification.purify(img, method)
        L.append({"n": 2, "name": LAYERS[1], "status": "pass", "detail": f"{pur['label']} · PSNR {pur['metrics']['psnr_db']} dB · {pur['ms']} ms"})
    else: L.append({"n": 2, "name": LAYERS[1], "status": "skipped", "detail": "Not requested"})
    if mode == "full":
        po, pd = model.predict(img), model.predict(out)
        import robustness as R; stab = R.stability(img)
        changed = po["available"] and po["top"][0]["label"] != pd["top"][0]["label"]
        pred = {"original": po, "defended": pd, "top1_changed": bool(changed)}
        if po["available"]:
            L.append({"n": 3, "name": LAYERS[2], "status": "warn" if (changed or (stab and stab["agreement"] < 1)) else "pass",
                      "detail": f"Top-1 stable under {round(stab['agreement']*3) if stab else 0}/3 quick transforms; {'changed' if changed else 'unchanged'} after purification"})
            if po["top"][0]["confidence"] < 0.5: warn.append(f"Low model confidence ({po['top'][0]['confidence']*100:.0f}%): treat output as highly uncertain.")
            if changed: warn.append("Prediction changed after purification: input sensitivity detected (could be noise, attack, or normal model fragility).")
        else:
            L.append({"n": 3, "name": LAYERS[2], "status": "fail", "detail": po["error"]}); warn.append("Model unavailable; no prediction produced.")
    else: L.append({"n": 3, "name": LAYERS[2], "status": "skipped", "detail": "Run the full pipeline to evaluate the model"})
    if s["risk"] != "Low Risk": warn.append("Elevated anomaly score. This is a heuristic, not proof of an attack.")
    guard = {"validated": "Type, size, decodability and minimum dimensions checked", "warnings": warn,
             "static": ["Academic prototype — outputs are not a medical diagnosis.", model.LIMITS if mode == "full" else "No model output generated in this mode."]}
    L.append({"n": 4, "name": LAYERS[3], "status": "warn" if warn else "pass", "detail": f"{len(warn)} warning(s)"})
    ms = round((time.perf_counter() - t0) * 1000, 1); now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    status = "completed_with_warnings" if warn else "completed"
    res = {"mode": mode, "filename": file.filename, "created_at": now, "processing_ms": ms, "status": status,
           "screening": s, "purification": pur, "prediction": pred, "stability": stab, "guardrails": guard}
    aid = db.x("INSERT INTO analyses(filename,created_at,mode,screening_score,risk_level,method,processing_ms,status,result_json) VALUES(?,?,?,?,?,?,?,?,?)",
               (file.filename, now, mode, s["score"], s["risk"], method if pur else None, ms, status, "{}"))
    L.append({"n": 5, "name": LAYERS[4], "status": "pass", "detail": f"Logged as #{aid} at {now}"})
    res.update(id=aid, layers=L, has_purified=out is not None)
    db.x("UPDATE analyses SET result_json=? WHERE id=?", (json.dumps(res), aid))
    cv2.imwrite(str(db.STORE / f"{aid}_original.png"), img)
    if out is not None: cv2.imwrite(str(db.STORE / f"{aid}_purified.png"), out)
    return res

@app.get("/api/history")
def history():
    return db.rows("SELECT id,filename,created_at,mode,screening_score,risk_level,method,processing_ms,status FROM analyses ORDER BY id DESC")

@app.get("/api/history/{aid}")
def detail(aid: int):
    r = db.one("SELECT result_json FROM analyses WHERE id=?", (aid,))
    if not r: raise HTTPException(404, "Record not found")
    return json.loads(r["result_json"])

@app.delete("/api/history/{aid}")
def delete(aid: int):
    db.x("DELETE FROM analyses WHERE id=?", (aid,))
    for k in ("original", "purified"): (db.STORE / f"{aid}_{k}.png").unlink(missing_ok=True)
    return {"deleted": aid}

@app.delete("/api/history")
def clear(confirm: bool = Query(False)):
    if not confirm: raise HTTPException(400, "Pass confirm=true to clear all history")
    db.x("DELETE FROM analyses")
    for f in db.STORE.glob("*.png"): f.unlink()
    return {"cleared": True}

@app.get("/api/images/{aid}/{kind}")
def image(aid: int, kind: str):
    if kind not in ("original", "purified"): raise HTTPException(404)
    p = db.STORE / f"{aid}_{kind}.png"
    if not p.exists(): raise HTTPException(404, "Image not available")
    return FileResponse(p, media_type="image/png", filename=f"{kind}_{aid}.png")

@app.get("/api/stats")
def stats():
    R = db.rows("SELECT id,filename,created_at,mode,screening_score,risk_level,method,processing_ms,status FROM analyses ORDER BY id DESC")
    sc = [r["screening_score"] for r in R]
    last = db.one("SELECT result_json FROM analyses ORDER BY id DESC LIMIT 1"); lf = db.one("SELECT id FROM analyses WHERE mode='full' ORDER BY id DESC LIMIT 1")
    M = {}
    for r in db.rows("SELECT method,result_json FROM analyses WHERE method IS NOT NULL"):
        j = json.loads(r["result_json"]); m = j["purification"]["metrics"]; d = M.setdefault(r["method"], {"n": 0, "psnr": 0, "ssim": 0, "ms": 0, "chg": 0, "nm": 0})
        d["n"] += 1; d["psnr"] += m["psnr_db"]; d["ssim"] += m["ssim"]; d["ms"] += j["purification"]["ms"]
        if j.get("prediction") and j["prediction"]["original"]["available"]: d["nm"] += 1; d["chg"] += j["prediction"]["top1_changed"]
    days = {}
    for r in R: days[r["created_at"][:10]] = days.get(r["created_at"][:10], 0) + 1
    cats = {}
    for r in R: cats[r["risk_level"]] = cats.get(r["risk_level"], 0) + 1
    return {"total": len(R), "flagged": sum(r["risk_level"] != "Low Risk" for r in R), "avg_score": round(sum(sc) / len(sc), 1) if sc else 0,
            "purifications": sum(r["method"] is not None for r in R), "recent": R[:6],
            "risk_hist": [{"range": f"{a}-{a+19}", "count": sum(a <= x < a + 20 or (a == 80 and x == 100) for x in sc)} for a in range(0, 100, 20)],
            "risk_cats": [{"name": k, "value": v} for k, v in cats.items()],
            "methods": [{"method": k, "n": v["n"], "psnr": round(v["psnr"] / v["n"], 2), "ssim": round(v["ssim"] / v["n"], 4), "ms": round(v["ms"] / v["n"], 2),
                         "changed_rate": round(100 * v["chg"] / v["nm"], 1) if v["nm"] else None} for k, v in M.items()],
            "timeline": [{"id": r["id"], "ms": r["processing_ms"]} for r in reversed(R[:30])],
            "per_day": [{"day": k, "count": v} for k, v in sorted(days.items())],
            "last_layers": json.loads(last["result_json"]).get("layers") if last else None, "last_full_id": lf["id"] if lf else None}

@app.post("/api/robustness")
def run_robust(eps: float = Query(0.01, ge=0.0, le=0.1)):
    try: res = robustness.run(eps)
    except FileNotFoundError as e: raise HTTPException(400, str(e))
    except RuntimeError as e: raise HTTPException(503, str(e))
    res["created_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    db.x("INSERT INTO robustness_runs(created_at,n_images,result_json) VALUES(?,?,?)", (res["created_at"], res["n_images"], json.dumps(res)))
    return res

@app.get("/api/robustness/latest")
def latest_robust():
    r = db.one("SELECT result_json FROM robustness_runs ORDER BY id DESC LIMIT 1")
    return json.loads(r["result_json"]) if r else None

@app.get("/api/model")
def model_info():
    p = model.predict(np.zeros((64, 64, 3), np.uint8), 1)
    return {"name": model.NAME, "available": p["available"], "error": p.get("error"), "limits": model.LIMITS}
