import React from "react";
import type { EventStatus, N8nDeliveryStatus, PaymentStatus } from "@/types/database";

export type BadgeTone =
  | "neutral"
  | "brand"
  | "indigo"
  | "success"
  | "warning"
  | "danger";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  brand: "bg-brand-50 text-brand-700 border-brand-200",
  indigo: "bg-indigoBrand-50 text-indigoBrand-700 border-indigoBrand-100",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  danger: "bg-red-50 text-red-700 border-red-200",
};

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const map: Record<PaymentStatus, { label: string; tone: BadgeTone; dot: string }> = {
    PAID: { label: "Lunas", tone: "success", dot: "bg-emerald-500" },
    PENDING: { label: "Menunggu Bayar", tone: "warning", dot: "bg-amber-500" },
    FAILED: { label: "Gagal", tone: "danger", dot: "bg-red-500" },
    EXPIRED: { label: "Kedaluwarsa", tone: "neutral", dot: "bg-slate-400" },
    CANCELLED: { label: "Dibatalkan", tone: "danger", dot: "bg-red-500" },
    REFUNDED: { label: "Refund", tone: "indigo", dot: "bg-indigo-500" },
  };
  const cfg = map[status];
  return (
    <Badge tone={cfg.tone}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </Badge>
  );
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const map: Record<EventStatus, { label: string; tone: BadgeTone }> = {
    published: { label: "Published", tone: "success" },
    draft: { label: "Draft", tone: "warning" },
    archived: { label: "Archived", tone: "neutral" },
  };
  const cfg = map[status];
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

export function N8nStatusBadge({ status }: { status: N8nDeliveryStatus | null }) {
  if (!status) return <Badge tone="neutral">Belum dikirim</Badge>;
  const map: Record<N8nDeliveryStatus, { label: string; tone: BadgeTone }> = {
    sent: { label: "Terkirim", tone: "success" },
    failed: { label: "Gagal", tone: "danger" },
    skipped: { label: "Belum Konfig", tone: "warning" },
  };
  const cfg = map[status];
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}
