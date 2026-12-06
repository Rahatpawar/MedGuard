import csv, cv2, numpy as np
from pathlib import Path
import model, purification
DATA = Path(__file__).parent / "data" / "test_images"
EXT = {".png", ".jpg", ".jpeg"}

def gauss(i, r): return np.clip(i + r.normal(0, 15, i.shape), 0, 255).astype(np.uint8)
def saltpep(i, r):
    o = i.copy(); m = r.random(i.shape[:2]); o[m < 0.01] = 0; o[m > 0.99] = 255; return o
TRANSFORMS = {"Noisy input (salt & pepper)": saltpep, "Gaussian noise (σ=15)": gauss,
              "Brightness +40": lambda i, r: cv2.convertScaleAbs(i, alpha=1, beta=40),
              "Contrast ×1.5": lambda i, r: cv2.convertScaleAbs(i, alpha=1.5, beta=0),
              "Blur (7×7)": lambda i, r: cv2.GaussianBlur(i, (7, 7), 2)}

def stability(img):
    """Quick single-image check used by Layer 3: does top-1 survive simple transforms?"""
    r = np.random.default_rng(7); base = model.predict(img, 1)
    if not base["available"]: return None
    out = []
    for n in ["Gaussian noise (σ=15)", "Brightness +40", "Blur (7×7)"]:
        p = model.predict(TRANSFORMS[n](img, r), 1)["top"][0]
        out.append({"name": n, "label": p["label"], "confidence": p["confidence"], "same_as_clean": p["label"] == base["top"][0]["label"]})
    return {"agreement": round(sum(v["same_as_clean"] for v in out) / len(out), 3), "variants": out}

def _labels():
    f = DATA / "labels.csv"
    if not f.exists(): return {}
    with open(f, newline="") as fh:
        return {r[0].strip(): r[1].strip().lower() for r in csv.reader(fh) if len(r) >= 2}

def run(eps):
    files = sorted(p for p in DATA.glob("*") if p.suffix.lower() in EXT)[:50]
    if not files: raise FileNotFoundError(f"No images found in {DATA}. See README 'Sample dataset'.")
    if not model.predict(cv2.imread(str(files[0])), 1)["available"]: raise RuntimeError("Model weights unavailable.")
    labels, rng, fg = _labels(), np.random.default_rng(42), f"FGSM (ε={eps})"
    names = list(TRANSFORMS) + [fg]
    A = {n: {"agree": 0, "dagree": 0, "correct": 0, "cdrop": 0.0} for n in names}
    n_img = clean_ok = n_lab = 0; samples = []
    hit = lambda lab, name: bool(lab) and (lab in name.lower() or name.lower() in lab)
    for p in files:
        img = cv2.imread(str(p))
        if img is None: continue
        n_img += 1; c = model.predict(img, 1)["top"][0]
        lab = labels.get(p.name); n_lab += bool(lab); clean_ok += hit(lab, c["label"])
        V = {n: f(img, rng) for n, f in TRANSFORMS.items()}; V[fg] = model.fgsm(img, eps)
        row = {"file": p.name, "clean": c["label"], "clean_conf": c["confidence"], "variants": {}}
        for n, v in V.items():
            q = model.predict(v, 1)["top"][0]
            d = model.predict(purification.purify(v, "median")[0], 1)["top"][0]
            a = A[n]; a["agree"] += q["label"] == c["label"]; a["dagree"] += d["label"] == c["label"]
            a["correct"] += hit(lab, q["label"]); a["cdrop"] += c["confidence"] - q["confidence"]
            row["variants"][n] = {"label": q["label"], "confidence": q["confidence"], "defended_label": d["label"]}
        if len(samples) < 12: samples.append(row)
    pct = lambda v, d=n_img: round(100 * v / d, 1)
    res = [{"name": n, "agreement": pct(a["agree"]), "defended_agreement": pct(a["dagree"]),
            "accuracy": pct(a["correct"], n_lab) if n_lab else None, "conf_drop": round(a["cdrop"] / n_img, 4),
            "accuracy_diff": (pct(a["correct"], n_lab) - pct(clean_ok, n_lab)) if n_lab else None} for n, a in A.items()]
    return {"n_images": n_img, "n_labelled": n_lab, "clean_accuracy": pct(clean_ok, n_lab) if n_lab else None,
            "eps": eps, "transforms": res, "robustness_score": round(sum(r["agreement"] for r in res) / len(res), 1),
            "samples": samples, "names": names,
            "notes": ["'Agreement' = share of images whose top-1 prediction is unchanged vs the clean input (stability, not correctness).",
                      "'Defended' = median-filter purification applied to the perturbed image before prediction.",
                      "'Accuracy' is only computed when data/test_images/labels.csv supplies labels in the model's own ImageNet label space.",
                      "The demo model is not a medical model; FGSM is white-box against this model only."]}
