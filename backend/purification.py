import time, cv2, numpy as np
from skimage.metrics import structural_similarity as ssim
from screening import sigma_est, sharpness

METHODS = {"gaussian": "Gaussian denoising (5×5, σ=1.2)", "median": "Median filtering (5×5)",
           "bilateral": "Bilateral filtering (d=9, σc=50, σs=50)", "resize_norm": "Resize (224²) + min-max normalisation"}

def _apply(img, m):
    if m == "gaussian": return cv2.GaussianBlur(img, (5, 5), 1.2)
    if m == "median": return cv2.medianBlur(img, 5)
    if m == "bilateral": return cv2.bilateralFilter(img, 9, 50, 50)
    if m == "resize_norm":
        s = cv2.resize(img, (224, 224), interpolation=cv2.INTER_AREA)
        s = cv2.normalize(s, None, 0, 255, cv2.NORM_MINMAX)
        return cv2.resize(s, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_CUBIC)
    raise ValueError(f"Unknown method '{m}'")

def purify(img, method):
    t = time.perf_counter(); out = _apply(img, method); ms = (time.perf_counter() - t) * 1000
    a, b = img.astype(np.float32), out.astype(np.float32)
    mse = float(np.mean((a - b) ** 2)); ga, gb = [cv2.cvtColor(i, cv2.COLOR_BGR2GRAY) for i in (img, out)]
    return out, {"method": method, "label": METHODS[method], "ms": round(ms, 2),
        "metrics": {"psnr_db": round(99.0 if mse == 0 else 10 * np.log10(255 ** 2 / mse), 2),
                    "ssim": round(float(ssim(ga, gb, data_range=255)), 4), "mse": round(mse, 3),
                    "noise_before": round(sigma_est(ga), 2), "noise_after": round(sigma_est(gb), 2),
                    "sharpness_before": round(sharpness(ga), 1), "sharpness_after": round(sharpness(gb), 1)},
        "note": "Purification can reduce some perturbations but does not remove every adversarial attack, and it may blur diagnostically relevant detail."}
