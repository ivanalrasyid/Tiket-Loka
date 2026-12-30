"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("TiketLoka runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-canvas px-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-card">
        <div className="mx-auto mb-5 w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">
          Terjadi Kendala Teknis
        </h2>
        <p className="text-sm text-slate-600 mb-6">
          {error.message || "Gagal memuat halaman. Silakan coba muat ulang sebentar lagi."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 text-white px-5 py-2.5 text-sm font-semibold hover:bg-brand-600 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Coba Lagi
        </button>
      </div>
    </div>
  );
}
