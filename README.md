# MaskAI — Real-Time Face Mask Detection Web App

A real-time face mask detection web application powered by a **React + Vite + Tailwind CSS** frontend and a **FastAPI + OpenCV + TensorFlow/Keras** backend. MaskAI captures live webcam frames in the browser, detects faces using OpenCV's Haar Cascade classifier, and classifies each detected face as `with_mask` or `without_mask` using a pre-trained MobileNetV2 Keras model.

---

## Features

- **Real-time Webcam Detection:** Live video feed with automatic bounding boxes, class labels, and confidence scores.
- **FastAPI Inference Server:** Lightweight REST API (`GET /health`, `POST /predict`) with CORS enabled for local development.
- **Pre-trained MobileNetV2 Model:** Loads an existing `.keras` model and dynamic `class_names.json` without requiring retraining.
- **Live Telemetry & Stats:** Displays active camera status, scanning latency (ms), total faces detected, masked vs. unmasked counts, and average confidence.
- **Multi-face Support:** Detects and classifies multiple faces in a single frame using batch inference.

---

## Tech Stack

### Backend
- **Python 3.13+**
- **FastAPI & Uvicorn** (API & ASGI server)
- **TensorFlow / Keras** (`>=2.20.0`)
- **OpenCV** (`opencv-python-headless>=4.10.0,<5`)
- **NumPy** (`>=2.1.0`)

### Frontend
- **React 18**
- **Vite**
- **Tailwind CSS**
- **Lucide React** (icons)

---

## Project Structure

```text
MaskAI/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, lifespan model loader, CORS, endpoints
│   │   ├── detector.py          # OpenCV Haar Cascade face detector
│   │   └── classifier.py        # Keras MobileNetV2 model loader & batch inference
│   ├── model/
│   │   ├── mask_detection_model.keras
│   │   └── class_names.json     # e.g. ["with_mask", "without_mask"]
│   ├── requirements.txt
│   └── test_api.py              # API smoke test script
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ControlPanel.jsx # Camera controls, health check, latency display
│   │   │   └── StatsGrid.jsx    # Live face count & confidence cards
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## Prerequisites

- **Python 3.13+** (recommended to match the backend `requirements.txt`)
- **Node.js 18+** and `npm`
- A working webcam
- Your pre-trained model files placed inside `backend/model/`:
  - `backend/model/mask_detection_model.keras`
  - `backend/model/class_names.json`

---

## Setup & Installation

### 1. Backend Setup

Open a terminal and navigate to the `backend` directory:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install --upgrade pip
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

> **Note:** Always run `pip` via `.\venv\Scripts\python.exe -m pip` on Windows to ensure packages are installed inside the virtual environment rather than global Python.
>
> **OpenCV Note:** This project pins `opencv-python-headless>=4.10.0,<5` so that `cv2.CascadeClassifier` and the bundled Haar cascade XML files (`haarcascade_frontalface_default.xml`) are available.

*(Optional)* Verify your backend setup and model loading with the smoke test:

```powershell
.\venv\Scripts\python.exe -m pip install httpx
.\venv\Scripts\python.exe test_api.py
```

Start the FastAPI server:

```powershell
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`.

### 2. Frontend Setup

Open a **second** terminal and navigate to the `frontend` directory:

```powershell
cd frontend
npm install
npm run dev
```

Open your browser and go to **`http://localhost:5173`**.

1. Confirm the header shows **API Online • Model Ready**.
2. Click **Start Camera** and grant webcam permission.
3. Test with and without a mask.

---

## API Endpoints

### `GET /health`
Returns server status, model load state, and loaded class labels.

**Example Response (`200 OK`):**
```json
{
  "status": "ok",
  "model_loaded": true,
  "class_names": ["with_mask", "without_mask"],
  "model_path": "model\\mask_detection_model.keras"
}
```

### `POST /predict`
Accepts a multipart image upload (`file`), detects faces, and returns bounding boxes and mask predictions.

**Request:** `multipart/form-data` with field `file` (JPEG/PNG image).

**Example Response (`200 OK`):**
```json
{
  "frame_size": { "width": 640, "height": 480 },
  "total_faces": 1,
  "with_mask": 1,
  "without_mask": 0,
  "predictions": [
    {
      "box": { "x": 180, "y": 120, "width": 200, "height": 200 },
      "label": "with_mask",
      "has_mask": true,
      "confidence": 0.768
    }
  ]
}
```

---

## Model & Preprocessing Notes

- **Input shape:** `(None, 224, 224, 3)` RGB
- **Output shape:** `(None, 1)` binary sigmoid
- **Class mapping:** `class_names.json` is `["with_mask", "without_mask"]` (`prob < 0.5` -> `with_mask`, `prob >= 0.5` -> `without_mask`).
- **Preprocessing:** The included model expects **raw `[0, 255]` float32 RGB arrays** (rescaling is not applied externally in `_preprocess_face`). If you swap in a different model, verify whether it expects raw `[0, 255]`, `x / 255.0`, or `mobilenet_v2.preprocess_input`.

---

## Troubleshooting

- **`AttributeError: module 'cv2' has no attribute 'CascadeClassifier'`**
  Ensure OpenCV 4.x is installed inside `venv`:
  ```powershell
  .\venv\Scripts\python.exe -m pip uninstall -y opencv-python-headless
  .\venv\Scripts\python.exe -m pip install --no-cache-dir --prefer-binary "opencv-python-headless>=4.10.0,<5"
  ```

- **`POST /predict` returns `503 Model is not loaded`**
  Confirm both `mask_detection_model.keras` and `class_names.json` exist in `backend/model/`.

- **Predictions stuck on one class (`without_mask` or `with_mask`)**
  Check that `_preprocess_face` in `backend/app/classifier.py` matches how your model was trained (raw `0–255` vs. `t / 255.0` vs. `preprocess_input`) and verify that `0`/`1` class indices match your training label order.