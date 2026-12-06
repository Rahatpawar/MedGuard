"""Creates SYNTHETIC (non-medical) smoke-test images in data/test_images. Not a real dataset."""
import cv2, numpy as np
from pathlib import Path
out = Path(__file__).parent / "data" / "test_images"; out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1)
for i in range(12):
    im = np.zeros((256, 256), np.uint8)
    for _ in range(4):
        cv2.ellipse(im, tuple(int(v) for v in rng.integers(60, 200, 2)), tuple(int(v) for v in rng.integers(20, 70, 2)), int(rng.integers(0, 180)), 0, 360, int(rng.integers(90, 230)), -1)
    im = cv2.GaussianBlur(im, (9, 9), 3)
    cv2.imwrite(str(out / f"synthetic_{i:02d}.png"), im)
print("Wrote 12 synthetic images to", out)
