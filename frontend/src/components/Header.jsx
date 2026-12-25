import React from "react";
import { ShieldCheck, Activity, WifiOff } from "lucide-react";

export default function Header({ backendStatus }) {
  const isOnline = backendStatus.state === "online";
  const isDegraded = backendStatus.state === "degraded";

  return (
    <header className="flex flex-col gap-4 border-b border-slate-800/80 pb-6 md:flex-row md:items-center md:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
            Face Mask Detection System
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time computer vision dashboard powered by OpenCV face detection
            and MobileNetV2 deep learning classification.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 self-start rounded-full border border-slate-800 bg-slate-900/80 px-3.5 py-2 text-xs font-medium md:self-auto">
        {isOnline ? (
          <>
            <Activity className="h-4 w-4 text-emerald-400" />
            <span className="text-emerald-300">API Online • Model Ready</span>
          </>
        ) : isDegraded ? (
          <>
            <WifiOff className="h-4 w-4 text-amber-400" />
            <span className="text-amber-300">API Online • Model Missing</span>
          </>
        ) : (
          <>
            <WifiOff className="h-4 w-4 text-rose-400" />
            <span className="text-rose-300">Backend Offline</span>
          </>
        )}
      </div>
    </header>
  );
}