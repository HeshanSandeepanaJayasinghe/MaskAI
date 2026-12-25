import React from "react";
import { VideoOff, AlertTriangle } from "lucide-react";

export default function WebcamStage({
  videoRef,
  overlayCanvasRef,
  captureCanvasRef,
  isCameraActive,
  errorMessage,
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl">
      <div className="relative aspect-video w-full">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`h-full w-full object-cover ${
            isCameraActive ? "block" : "hidden"
          }`}
        />

        <canvas
          ref={overlayCanvasRef}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
            isCameraActive ? "block" : "hidden"
          }`}
        />

        {/* Hidden canvas used to extract frames for backend inference */}
        <canvas ref={captureCanvasRef} className="hidden" />

        {!isCameraActive && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-slate-500">
              <VideoOff className="h-10 w-10" />
            </div>
            <h2 className="text-lg font-semibold text-slate-200">
              Camera Feed Inactive
            </h2>
            <p className="max-w-sm text-sm text-slate-400">
              Click <span className="font-medium text-emerald-400">Start Camera</span>{" "}
              to grant webcam permission and begin real-time face mask detection.
            </p>
          </div>
        )}

        {errorMessage && (
          <div className="absolute bottom-4 left-4 right-4 flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/90 px-4 py-3 text-sm text-rose-200 backdrop-blur-sm">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Classification Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 bg-slate-900/70 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            WITH MASK (Green)
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-300">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
            WITHOUT MASK (Red)
          </span>
        </div>
        <span className="text-slate-500">Input Resolution: 224×224 RGB</span>
      </div>
    </div>
  );
}