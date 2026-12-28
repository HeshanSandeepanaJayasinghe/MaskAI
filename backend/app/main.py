from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Dict

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.classifier import MaskClassifier
from app.detector import FaceDetector

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "model" / "mask_detection_model.keras"
CLASS_NAMES_PATH = BASE_DIR / "model" / "class_names.json"

detector = FaceDetector()
classifier = MaskClassifier(MODEL_PATH, CLASS_NAMES_PATH)


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        classifier.load()
        print(f"[INFO] Loaded model from {MODEL_PATH}")
        print(f"[INFO] Loaded class names: {classifier.class_names}")
    except Exception as exc:
        print(f"[ERROR] Failed to load model at startup: {exc}")
    yield


app = FastAPI(
    title="Face Mask Detection API",
    description="Real-time face mask classification API powered by FastAPI, OpenCV, and TensorFlow/Keras.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check() -> Dict[str, Any]:
    return {
        "status": "ok" if classifier.is_loaded else "degraded",
        "model_loaded": classifier.is_loaded,
        "class_names": classifier.class_names,
        "model_path": str(MODEL_PATH.relative_to(BASE_DIR)),
    }


@app.post("/predict")
async def predict_mask(file: UploadFile = File(...)) -> Dict[str, Any]:
    if not classifier.is_loaded:
        raise HTTPException(
            status_code=503,
            detail="Model is not loaded on the server. Check backend/model/ files.",
        )

    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image.")

    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Empty image payload.")

    np_buffer = np.frombuffer(contents, dtype=np.uint8)
    bgr_image = cv2.imdecode(np_buffer, cv2.IMREAD_COLOR)
    if bgr_image is None:
        raise HTTPException(status_code=400, detail="Could not decode image data.")

    try:
        boxes = detector.detect_faces(bgr_image)
        predictions = classifier.predict_faces(bgr_image, boxes)
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Inference error: {str(exc)}"
        ) from exc

    height, width = bgr_image.shape[:2]
    with_mask_count = sum(1 for item in predictions if item["has_mask"])
    without_mask_count = len(predictions) - with_mask_count

    return {
        "frame_size": {"width": width, "height": height},
        "total_faces": len(predictions),
        "with_mask": with_mask_count,
        "without_mask": without_mask_count,
        "predictions": predictions,
    }