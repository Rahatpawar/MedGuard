# MedGuard – Adversarial Attacks in the Medical Domain (MCA capstone prototype)

Academic research prototype. **Not a diagnostic system.** Screening scores are experimental heuristics, not proof of attack.

## Structure
```
medguard/
├─ backend/   main.py (FastAPI routes + 5-layer pipeline) · screening.py · purification.py · model.py · robustness.py · db.py
│             requirements.txt · make_demo_images.py · data/test_images/ (your dataset) · data/app.db + storage/ (auto-created)
└─ frontend/  package.json · vite/tailwind/ts configs · src/{App,pages,ui,api}.tsx|ts
```

## Run locally (Python 3.10+, Node 18+)
```bash
# Terminal 1 – backend
cd backend && python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --port 8000
# Terminal 2 – frontend
cd frontend && npm install && npm run dev      # open http://localhost:5173
```
The first prediction downloads ResNet-18 ImageNet weights (~45 MB) via torchvision and caches them. If you are offline, prediction shows "weights unavailable" instead of inventing output.

## What is real vs. not
| Component | Status |
|---|---|
| Screening (Immerkaer noise σ, median-outlier fraction, FFT high-frequency ratio, channel inconsistency; weighted 0–100) | Real, deterministic, uncalibrated thresholds |
| Purification: Gaussian, median, bilateral, resize+normalise; PSNR/SSIM/noise/sharpness | Real (OpenCV, scikit-image) |
| Prediction | Real **ImageNet** ResNet-18 — a demo model, not medical; labels are not diagnoses |
| Robustness: salt&pepper, Gaussian noise, brightness, contrast, blur, FGSM, purified re-test | Real, runs on your test folder |
| Guardrails, SQLite logging, analytics | Real; all charts derive from saved data |
| Clinical accuracy / benchmark numbers | **Not provided** (nothing fabricated) |

## Sample dataset
Place 20–50 images (PNG/JPG) in `backend/data/test_images/`. Use only datasets you are authorised to use (e.g. a public chest X-ray set from Kaggle or MedMNIST exported to PNG). Quick smoke test with synthetic, non-medical images: `python make_demo_images.py`.
Optional `labels.csv` (`filename,label`): labels must be in the model's own ImageNet label space for "accuracy" to be computed; without it the app reports *prediction agreement with the clean input* (stability) and labels it as such.

## Sample testing workflow
1. **Screening** → upload a clean image (expect low score), then the same image with added noise (expect higher score and flagged signals).
2. **Purification** → run median/Gaussian/bilateral; compare, check PSNR/SSIM, download the result.
3. **Defense pipeline** → run all 5 layers; inspect layer status, original vs purified predictions, guardrail warnings.
4. **Robustness** → run the evaluation (try FGSM ε = 0.005, 0.01, 0.03).
5. **Analytics / Comparison / History** → review charts, view or delete records, clear history (asks for confirmation).

API docs: http://localhost:8000/docs
