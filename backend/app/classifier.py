import json
from pathlib import Path
from typing import Any, Dict, List, Tuple

import cv2
import numpy as np
import tensorflow as tf
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input


class MaskClassifier:
    """Loads a trained Keras MobileNetV2 model once and performs batch inference."""

    INPUT_SIZE = (224, 224)

    def __init__(self, model_path: Path, class_names_path: Path) -> None:
        self.model_path = model_path
        self.class_names_path = class_names_path
        self.model: tf.keras.Model | None = None
        self.class_names: List[str] = []

    def load(self) -> None:
        if not self.model_path.exists():
            raise FileNotFoundError(f"Model file not found: {self.model_path}")
        if not self.class_names_path.exists():
            raise FileNotFoundError(
                f"Class names file not found: {self.class_names_path}"
            )

        with open(self.class_names_path, "r", encoding="utf-8") as f:
            loaded_names = json.load(f)

        if not isinstance(loaded_names, list) or len(loaded_names) < 2:
            raise ValueError(
                "class_names.json must be a JSON array with at least 2 class labels."
            )

        self.class_names = [str(name) for name in loaded_names]
        self.model = tf.keras.models.load_model(str(self.model_path))

    @property
    def is_loaded(self) -> bool:
        return self.model is not None and len(self.class_names) >= 2

    def _preprocess_face(self, bgr_face: np.ndarray) -> np.ndarray:
        """Convert BGR -> RGB, resize to 224x224, and apply MobileNetV2 normalization."""
        rgb_face = cv2.cvtColor(bgr_face, cv2.COLOR_BGR2RGB)
        resized = cv2.resize(rgb_face, self.INPUT_SIZE, interpolation=cv2.INTER_AREA)
        face_array = np.asarray(resized, dtype=np.float32)
        return preprocess_input(face_array)

    @staticmethod
    def _is_with_mask_label(label: str) -> bool:
        """Determine whether a class label represents wearing a mask."""
        normalized = label.lower().replace("-", "_").replace(" ", "_")
        negative_tokens = ("without", "no_mask", "nomask", "unmasked", "incorrect")
        if any(token in normalized for token in negative_tokens):
            return False
        return "mask" in normalized

    def predict_faces(
        self, bgr_image: np.ndarray, boxes: List[Tuple[int, int, int, int]]
    ) -> List[Dict[str, Any]]:
        if not self.is_loaded or self.model is None:
            raise RuntimeError("Model is not loaded.")

        if not boxes:
            return []

        height, width = bgr_image.shape[:2]
        preprocessed_batch: List[np.ndarray] = []
        valid_boxes: List[Tuple[int, int, int, int]] = []

        for (x, y, w, h) in boxes:
            x1 = max(0, x)
            y1 = max(0, y)
            x2 = min(width, x + w)
            y2 = min(height, y + h)

            if x2 <= x1 or y2 <= y1:
                continue

            face_roi = bgr_image[y1:y2, x1:x2]
            preprocessed_batch.append(self._preprocess_face(face_roi))
            valid_boxes.append((x1, y1, x2 - x1, y2 - y1))

        if not preprocessed_batch:
            return []

        batch_array = np.stack(preprocessed_batch, axis=0)
        raw_preds = self.model.predict(batch_array, verbose=0)

        results: List[Dict[str, Any]] = []
        for idx, (x, y, w, h) in enumerate(valid_boxes):
            pred = raw_preds[idx]

            if pred.shape[-1] == 1:
                prob = float(pred[0])
                class_idx = 1 if prob >= 0.5 else 0
                confidence = prob if class_idx == 1 else (1.0 - prob)
            else:
                class_idx = int(np.argmax(pred))
                confidence = float(pred[class_idx])

            label = self.class_names[class_idx]
            results.append(
                {
                    "box": {"x": x, "y": y, "width": w, "height": h},
                    "label": label,
                    "has_mask": self._is_with_mask_label(label),
                    "confidence": round(confidence, 4),
                }
            )

        return results