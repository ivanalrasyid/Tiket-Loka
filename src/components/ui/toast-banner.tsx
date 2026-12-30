"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type AlertTone = "success" | "error" | "warning" | "info";

const STYLES: Record<AlertTone, { wrap: string; icon: React.ReactNode }> = {
  success: {
    wrap: "bg-emerald-50 border-emerald-200 text-emerald-900",
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />,
  },
  error: {
    wrap: "bg-red-50 border-red-200 text-red-900",
    icon: <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />,
  },
  warning: {
    wrap: "bg-amber-50 border-amber-200 text-amber-900",
    icon: <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />,
  },
  info: {
    wrap: "bg-indigoBrand-50 border-indigoBrand-100 text-indigoBrand-700",
    icon: <Info className="w-4 h-4 text-indigoBrand-600 shrink-0 mt-0.5" />,
  },
};

export function ToastBanner({
  tone = "info",
  message,
  onDismiss,
  className = "",
}: {
  tone?: AlertTone;
  message: string;
  onDismiss?: () => void;
  className?: string;
}) {
  const cfg = STYLES[tone];
  return (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${cfg.wrap} ${className}`}
    >
      {cfg.icon}
      <p className="flex-1 leading-relaxed font-medium">{message}</p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup pesan"
          className="opacity-70 hover:opacity-100 p-0.5"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
