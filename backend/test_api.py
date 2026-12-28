import cv2
import numpy as np
from fastapi.testclient import TestClient
from app.main import app


def main() -> None:
    with TestClient(app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        print("GET /health ->", response.json())

        blank = np.zeros((480, 640, 3), dtype=np.uint8)
        ok, encoded = cv2.imencode(".jpg", blank)
        assert ok
        pred = client.post(
            "/predict",
            files={"file": ("frame.jpg", encoded.tobytes(), "image/jpeg")},
        )
        print("POST /predict ->", pred.status_code, pred.json())


if __name__ == "__main__":
    main()