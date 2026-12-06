"""Experimental anomaly screening using deterministic image statistics (no ML, no randomness)."""
import cv2, numpy as np

def _c(v): return float(np.clip(v, 0, 1))

def sigma_est(g):
    """Immerkaer fast noise-sigma estimate."""
    h, w = g.shape
    if h < 3 or w < 3: return 0.0
    k = np.array([[1, -2, 1], [-2, 4, -2], [1, -2, 1]], np.float32)
    r = cv2.filter2D(g.astype(np.float32), -1, k)[1:-1, 1:-1]
    return float(np.sqrt(np.pi / 2) * np.abs(r).sum() / (6 * (w - 2) * (h - 2)))

def sharpness(g): return float(cv2.Laplacian(g, cv2.CV_64F).var())

def screen(img):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    sig = sigma_est(g)
    med = cv2.medianBlur(g, 3)
    outl = float(np.mean(cv2.absdiff(g, med) > 40))
    g2 = cv2.resize(g, (256, 256), interpolation=cv2.INTER_AREA).astype(np.float32)
    f = np.fft.fftshift(np.abs(np.fft.fft2(g2 - g2.mean())) ** 2)
    yy, xx = np.mgrid[-128:128, -128:128]
    hf = float(f[np.hypot(yy, xx) > 64].sum() / max(f.sum(), 1e-9))
    b, gc, r = [img[:, :, i].astype(np.float32) for i in range(3)]
    chan = float((np.abs(b - gc) + np.abs(gc - r)).mean() / 2)
    S = [
     ("Estimated noise level", sig, _c((sig - 3) / 12), 0.35, f"{sig:.2f} (σ, 8-bit scale)",
      "Laplacian-residual (Immerkaer) noise estimate; high values suggest added high-frequency noise, as adversarial or sensor noise would."),
     ("Isolated pixel outliers", outl, _c((outl - 0.002) / 0.02), 0.25, f"{outl*100:.2f}% of pixels",
      "Share of pixels deviating >40 levels from their 3×3 median; unusual for smooth anatomy."),
     ("High-frequency energy ratio", hf, _c((hf - 0.001) / 0.02), 0.25, f"{hf:.4f}",
      "Fraction of spectral energy in the upper frequency band (FFT)."),
     ("Colour-channel inconsistency", chan, _c(chan / 15), 0.15, f"{chan:.2f}",
      "Medical images are normally greyscale; differing R/G/B channels are unexpected."),
    ]
    score = round(100 * sum(s[2] * s[3] for s in S), 1)
    risk = "Low Risk" if score < 33 else "Medium Risk" if score < 66 else "High Risk"
    signals = [{"name": n, "raw": round(v, 5), "display": d, "strength": round(s, 3),
                "flagged": s >= 0.5, "explanation": e} for n, v, s, _, d, e in S]
    flagged = [s["name"] for s in signals if s["flagged"]]
    why = ("Flagged signals: " + ", ".join(flagged) + ".") if flagged else "No individual signal exceeded its flag threshold."
    return {"score": score, "risk": risk, "signals": signals, "summary": why,
            "quality": {"width": img.shape[1], "height": img.shape[0], "brightness": round(float(g.mean()), 1),
                        "contrast": round(float(g.std()), 1), "sharpness": round(sharpness(g), 1), "noise_sigma": round(sig, 2)},
            "disclaimer": "Experimental heuristic anomaly score. It is NOT proof of an adversarial attack; clean images can score high and attacks can score low. Thresholds are uncalibrated."}
