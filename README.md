# MedGuard – AI-Based Medical Image Security

**An academic research prototype for medical image screening, purification, adversarial attack detection, and model robustness evaluation.**

MedGuard explores how image-processing and machine-learning techniques can help identify suspicious image patterns and evaluate the robustness of image classification systems.

> **Disclaimer:** MedGuard is an experimental academic prototype, not a medical diagnostic system. Screening scores are heuristic indicators and do not prove that an image has been attacked.

## Key Features

- **Image Screening:** Analyze noise, median outliers, high-frequency components, and channel inconsistencies.
- **Image Purification:** Apply Gaussian, median, and bilateral filtering, along with resizing and normalization.
- **AI Prediction:** Use ResNet-18 pretrained on ImageNet for demonstration classification.
- **Adversarial Robustness:** Evaluate model behavior under image perturbations, including FGSM.
- **Defense Pipeline:** Run multiple screening, purification, prediction, and evaluation stages.
- **Analytics and History:** Store and review experiment records using SQLite.
- **Performance Metrics:** Examine PSNR, SSIM, noise, sharpness, and prediction stability.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| AI/ML | PyTorch, Torchvision, ResNet-18 |
| Image Processing | OpenCV, scikit-image |
| Database | SQLite |
| API Documentation | FastAPI / Swagger UI |
| Version Control | Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[FastAPI Backend]
    C --> D[Image Screening]
    D --> E[Image Purification]
    E --> F[ResNet-18 Prediction]
    F --> G[Robustness Evaluation]
    G --> H[Results and Analytics]
    C --> I[SQLite Database]
    C --> J[Image Storage]
    H --> B
```

## Project Structure

```text
MedGuard/
├── backend/
│   ├── main.py
│   ├── screening.py
│   ├── purification.py
│   ├── model.py
│   ├── robustness.py
│   ├── db.py
│   ├── requirements.txt
│   └── make_demo_images.py
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── api.ts
│   │   ├── pages.tsx
│   │   ├── ui.tsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.ts
│
├── .gitignore
└── README.md
```

Runtime databases, generated images, and test datasets are kept out of version control.

## Installation and Setup

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Rahatpawar/MedGuard.git
cd MedGuard
```

### 2. Setup Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
```

For Windows:

```bash
.venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start backend:

```bash
uvicorn main:app --reload --port 8000
```

Backend API:

http://localhost:8000

API documentation:

http://localhost:8000/docs

### 3. Setup Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend URL displayed by Vite, normally:

http://localhost:5173

## AI/ML Models and Techniques

### ResNet-18

MedGuard uses a pretrained ResNet-18 ImageNet model for demonstration image classification.

The model is not trained or validated as a medical diagnostic classifier.

### Image Screening

The screening module examines:

- Image noise estimation
- Median outlier fraction
- FFT high-frequency ratio
- Channel inconsistency

These signals are combined into a heuristic screening score.

### Image Purification

Available image-processing techniques include:

- Gaussian filtering
- Median filtering
- Bilateral filtering
- Image resizing and normalization

### Adversarial Robustness Testing

The robustness module supports experiments involving:

- Salt-and-pepper noise
- Gaussian noise
- Brightness changes
- Contrast changes
- Blur
- Fast Gradient Sign Method (FGSM)

## Evaluation Metrics

| Metric | Purpose |
|---|---|
| PSNR | Image reconstruction quality |
| SSIM | Structural similarity |
| Noise estimation | Noise analysis |
| Sharpness | Image detail comparison |
| Prediction stability | Compare predictions before and after perturbations |

No clinical accuracy or benchmark performance is claimed without a validated medical dataset and experimental results.

## Dataset

Place authorized PNG/JPG test images in:

```text
backend/data/test_images/
```

Generate synthetic demo images using:

```bash
cd backend
python make_demo_images.py
```

Use only datasets that you have permission to use and redistribute. Do not upload identifiable patient images or private medical records.

## Current Limitations

- Screening thresholds are experimental and uncalibrated.
- ResNet-18 uses ImageNet weights, not a validated medical imaging model.
- No clinical diagnostic accuracy is established.
- Results depend on the input data and model configuration.
- Further validation is required before any real-world medical application.

## Future Scope

- Evaluate medical-domain-specific models.
- Calibrate screening thresholds using authorized datasets.
- Expand adversarial attack detection techniques.
- Improve purification and defense strategies.
- Add comprehensive automated testing.
- Conduct reproducible performance benchmarking.
- Improve deployment and monitoring.

## Author

**Rahat Pawar**

GitHub: https://github.com/Rahatpawar

Project: MedGuard – MCA Academic Capstone

---

*MedGuard is developed for academic research, experimentation, and educational purposes only.*