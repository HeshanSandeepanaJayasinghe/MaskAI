import React from "react";
import { Users, ShieldCheck, ShieldAlert, Gauge } from "lucide-react";

export default function StatsGrid({ stats }) {
  const cards = [
    {
      label: "Faces Detected",
      value: stats.totalFaces,
      icon: Users,
      accent: "text-sky-400",
      border: "border-sky-500/20",
      bg: "bg-sky-500/10",
    },
    {
      label: "With Mask",
      value: stats.withMask,
      icon: ShieldCheck,
      accent: "text-emerald-400",
      border: "border-emerald-500/20",
      bg: "bg-emerald-500/10",
    },
    {
      label: "Without Mask",
      value: stats.withoutMask,
      icon: ShieldAlert,
      accent: "text-rose-400",
      border: "border-rose-500/20",
      bg: "bg-rose-500/10",
    },
    {
      label: "Avg. Confidence",
      value:
        stats.totalFaces > 0
          ? `${(stats.avgConfidence * 100).toFixed(1)}%`
          : "—",
      icon: Gauge,
      accent: "text-violet-400",
      border: "border-violet-500/20",
      bg: "bg-violet-500/10",
    },
  ];

  return (
    <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 backdrop-blur-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                {card.label}
              </span>
              <div
                className={`rounded-lg border p-2 ${card.border} ${card.bg} ${card.accent}`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-white">
              {card.value}
            </p>
          </div>
        );
      })}
    </section>
  );
}