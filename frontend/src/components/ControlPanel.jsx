import React from "react";
import { Camera, CameraOff, Radar, RefreshCw } from "lucide-react";

export default function ControlPanel({
  isCameraActive,
  isDetecting,
  latencyMs,
  onStartCamera,
  onStopCamera,
  onCheckHealth,
}) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={onStartCamera}
          disabled={isCameraActive}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Camera className="h-4 w-4" />
          Start Camera
        </button>

        <button
          onClick={onStopCamera}
          disabled={!isCameraActive}
          className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <CameraOff className="h-4 w-4" />
          Stop Camera
        </button>

        <button
          onClick={onCheckHealth}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3.5 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
        >
          <RefreshCw className="h-4 w-4" />
          Check API
        </button>
      </div>

      <div className="flex items-center gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Radar
            className={`h-4 w-4 ${
              isDetecting
                ? "animate-pulse text-emerald-400"
                : "text-slate-500"
            }`}
          />
          <span>
            Status:{" "}
            <strong className="text-slate-200">
              {isDetecting ? "Active Scanning" : isCameraActive ? "Standby" : "Offline"}
            </strong>
          </span>
        </div>

        <div className="hidden h-4 w-px bg-slate-800 sm:block" />

        <span>
          Latency:{" "}
          <strong className="text-slate-200">
            {latencyMs !== null ? `${latencyMs} ms` : "—"}
          </strong>
        </span>
      </div>
    </div>
  );
}