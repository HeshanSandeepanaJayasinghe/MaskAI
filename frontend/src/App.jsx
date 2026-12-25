import React, { useCallback, useEffect, useRef, useState } from "react";
import Header from "./components/Header";
import StatsGrid from "./components/StatsGrid";
import ControlPanel from "./components/ControlPanel";
import WebcamStage from "./components/WebcamStage";
import { checkBackendHealth, predictFrame } from "./services/api";

const FRAME_INTERVAL_MS = 250;

export default function App() {
  const videoRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const captureCanvasRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const isInFlightRef = useRef(false);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [latencyMs, setLatencyMs] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [backendStatus, setBackendStatus] = useState({
    state: "offline",
    classNames: [],
  });
  const [stats, setStats] = useState({
    totalFaces: 0,
    withMask: 0,
    withoutMask: 0,
    avgConfidence: 0,
  });

  const refreshHealth = useCallback(async () => {
    try {
      const data = await checkBackendHealth();
      setBackendStatus({
        state: data.model_loaded ? "online" : "degraded",
        classNames: data.class_names || [],
      });
    } catch {
      setBackendStatus({ state: "offline", classNames: [] });
    }
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const clearOverlay = useCallback(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const drawPredictions = useCallback((items, frameSize) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas || !frameSize) return;

    canvas.width = frameSize.width;
    canvas.height = frameSize.height;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    items.forEach((item) => {
      const { x, y, width, height } = item.box;
      const color = item.has_mask ? "#10b981" : "#f43f5e";
      const labelText = `${item.label} ${(item.confidence * 100).toFixed(1)}%`;

      // Bounding box
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, width, height);

      // Label badge background
      ctx.font = "bold 15px Inter, system-ui, sans-serif";
      const textWidth = ctx.measureText(labelText).width;
      const badgeHeight = 26;
      const badgeY = Math.max(0, y - badgeHeight);

      ctx.fillStyle = color;
      ctx.fillRect(x, badgeY, textWidth + 14, badgeHeight);

      // Label text
      ctx.fillStyle = "#020617";
      ctx.fillText(labelText, x + 7, badgeY + 18);
    });
  }, []);

  const captureAndPredict = useCallback(async () => {
    if (isInFlightRef.current) return;

    const video = videoRef.current;
    const captureCanvas = captureCanvasRef.current;
    if (!video || !captureCanvas || video.readyState < 2) return;

    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!width || !height) return;

    captureCanvas.width = width;
    captureCanvas.height = height;

    const ctx = captureCanvas.getContext("2d");
    ctx.drawImage(video, 0, 0, width, height);

    isInFlightRef.current = true;
    setIsDetecting(true);
    const startTime = performance.now();

    try {
      const blob = await new Promise((resolve, reject) => {
        captureCanvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Failed to encode frame"))),
          "image/jpeg",
          0.8
        );
      });

      const result = await predictFrame(blob);
      const elapsed = Math.round(performance.now() - startTime);
      setLatencyMs(elapsed);
      setErrorMessage("");

      const preds = result.predictions || [];
      setPredictions(preds);
      drawPredictions(preds, result.frame_size);

      const avgConfidence =
        preds.length > 0
          ? preds.reduce((sum, item) => sum + item.confidence, 0) / preds.length
          : 0;

      setStats({
        totalFaces: result.total_faces ?? preds.length,
        withMask: result.with_mask ?? 0,
        withoutMask: result.without_mask ?? 0,
        avgConfidence,
      });
    } catch (err) {
      setErrorMessage(err.message || "Error communicating with backend API.");
    } finally {
      isInFlightRef.current = false;
    }
  }, [drawPredictions]);

  const stopCamera = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    isInFlightRef.current = false;
    setIsCameraActive(false);
    setIsDetecting(false);
    setLatencyMs(null);
    setPredictions([]);
    setStats({ totalFaces: 0, withMask: 0, withoutMask: 0, avgConfidence: 0 });
    clearOverlay();
  }, [clearOverlay]);

  const startCamera = useCallback(async () => {
    setErrorMessage("");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage("Your browser does not support webcam access.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      setIsCameraActive(true);
      await refreshHealth();

      intervalRef.current = setInterval(() => {
        captureAndPredict();
      }, FRAME_INTERVAL_MS);
    } catch (err) {
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setErrorMessage(
          "Camera permission was denied. Please allow camera access in your browser settings and try again."
        );
      } else if (err.name === "NotFoundError") {
        setErrorMessage("No webcam device was found on this system.");
      } else {
        setErrorMessage(`Unable to start camera: ${err.message}`);
      }
    }
  }, [captureAndPredict, refreshHealth]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-4 py-8 md:px-8">
      <Header backendStatus={backendStatus} />

      <StatsGrid stats={stats} />

      <ControlPanel
        isCameraActive={isCameraActive}
        isDetecting={isDetecting}
        latencyMs={latencyMs}
        onStartCamera={startCamera}
        onStopCamera={stopCamera}
        onCheckHealth={refreshHealth}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <WebcamStage
            videoRef={videoRef}
            overlayCanvasRef={overlayCanvasRef}
            captureCanvasRef={captureCanvasRef}
            isCameraActive={isCameraActive}
            errorMessage={errorMessage}
          />
        </div>

        <aside className="flex flex-col rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Live Detections
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Per-face classification results from the latest frame.
          </p>

          <div className="mt-4 flex flex-1 flex-col gap-2.5 overflow-y-auto">
            {predictions.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                {isCameraActive
                  ? "No faces detected in the current frame."
                  : "Start the camera to see live predictions."}
              </div>
            ) : (
              predictions.map((item, idx) => (
                <div
                  key={`${item.box.x}-${item.box.y}-${idx}`}
                  className={`rounded-xl border p-3 ${
                    item.has_mask
                      ? "border-emerald-500/30 bg-emerald-500/10"
                      : "border-rose-500/30 bg-rose-500/10"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-sm font-semibold ${
                        item.has_mask ? "text-emerald-300" : "text-rose-300"
                      }`}
                    >
                      {item.label}
                    </span>
                    <span className="font-mono text-xs font-semibold text-white">
                      {(item.confidence * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-950/60">
                    <div
                      className={`h-full rounded-full ${
                        item.has_mask ? "bg-emerald-500" : "bg-rose-500"
                      }`}
                      style={{ width: `${Math.round(item.confidence * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}