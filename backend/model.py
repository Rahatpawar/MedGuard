import time, cv2, numpy as np
NAME = "ResNet-18 (torchvision, ImageNet-1k pretrained)"
LIMITS = ("DEMO MODEL: trained on everyday ImageNet photos, not medical images. Labels are NOT clinical findings "
          "and must never be read as a diagnosis.")
_s = {"m": None, "cats": None, "err": None, "tried": False}

def _load():
    if not _s["tried"]:
        _s["tried"] = True
        try:
            import torchvision
            w = torchvision.models.ResNet18_Weights.DEFAULT
            _s["m"] = torchvision.models.resnet18(weights=w).eval(); _s["cats"] = w.meta["categories"]
        except Exception as e:  # offline first run, torch missing, etc.
            _s["err"] = str(e)
    return _s["m"]

def _tensor(img):
    import torch
    rgb = cv2.cvtColor(cv2.resize(img, (224, 224), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)
    return torch.from_numpy(rgb).float().div(255).permute(2, 0, 1).unsqueeze(0)

def _fwd(m, x):
    import torch
    mean = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1); std = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)
    return m((x - mean) / std)

def predict(img, k=5):
    m = _load()
    if m is None:
        return {"available": False, "model": NAME, "limits": LIMITS, "top": [], "ms": 0,
                "error": f"Pretrained weights could not be loaded ({_s['err']}). Connect to the internet once to cache them."}
    import torch
    t = time.perf_counter()
    with torch.no_grad(): p = torch.softmax(_fwd(m, _tensor(img)), 1)[0]
    v, i = p.topk(k)
    return {"available": True, "model": NAME, "limits": LIMITS, "ms": round((time.perf_counter() - t) * 1000, 1),
            "top": [{"label": _s["cats"][int(a)], "confidence": round(float(b), 4)} for b, a in zip(v, i)]}

def fgsm(img, eps):
    """Untargeted FGSM against the model's own top-1 prediction. Local research use on authorised data only."""
    import torch, torch.nn.functional as F
    m = _load(); x = _tensor(img).requires_grad_(True)
    out = _fwd(m, x); F.cross_entropy(out, out.argmax(1)).backward()
    adv = (x + eps * x.grad.sign()).clamp(0, 1)
    arr = (adv[0].permute(1, 2, 0).detach().numpy() * 255).round().astype(np.uint8)
    return cv2.cvtColor(arr, cv2.COLOR_RGB2BGR)
