import React from "react";

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  tone = "slate",
}: {
  label: string;
  value: string;
  sublabel?: string;
  icon: React.ReactNode;
  tone?: "brand" | "indigo" | "emerald" | "amber" | "slate";
}) {
  const tints = {
    brand: "bg-brand-50 text-brand-600",
    indigo: "bg-indigoBrand-50 text-indigoBrand-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    slate: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-card flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <span
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tints[tone]}`}
        >
          {icon}
        </span>
      </div>
      <div>
        <p className="text-2xl font-extrabold text-slate-900 tabular-nums tracking-tight">
          {value}
        </p>
        {sublabel && <p className="text-xs text-slate-500 mt-1">{sublabel}</p>}
      </div>
    </div>
  );
}
