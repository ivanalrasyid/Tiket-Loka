import Link from "next/link";
import { Ticket, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-canvas px-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-card">
        <div className="mx-auto mb-5 w-14 h-14 rounded-2xl bg-brand-50 text-brand-500 flex items-center justify-center">
          <Ticket className="w-7 h-7" />
        </div>
        <p className="font-mono text-xs font-semibold tracking-widest text-brand-600 uppercase mb-2">
          404 · Tidak Ditemukan
        </p>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">
          Halaman atau Event Tidak Tersedia
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          Tautan mungkin sudah kedaluwarsa, dipindahkan, atau event belum dipublikasikan.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 text-white px-5 py-2.5 text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
