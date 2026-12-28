# MaskAI

A real-time Face Mask Detection web application built with **React**, **Vite**, **Tailwind CSS**, **FastAPI**, **OpenCV**, and **TensorFlow/Keras**. It uses your pre-trained MobileNetV2 model to detect and classify multiple faces from a live webcam feed.

## Technologies Used

- **Frontend:** React, Vite, JavaScript, Tailwind CSS, Lucide React
- **Backend:** Python, FastAPI, Uvicorn, TensorFlow/Keras, OpenCV, NumPy

## Model File Placement

Place your trained model files inside `backend/model/` before starting the backend:

```text
backend/
└── model/
    ├── mask_detection_model.keras
    └── class_names.json