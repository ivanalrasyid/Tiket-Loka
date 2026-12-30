import { Database, Terminal, FileCode2 } from "lucide-react";

export function SetupNotice() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div className="space-y-3 flex-1">
            <div>
              <h2 className="text-sm font-bold text-amber-950">
                Mode Persiapan: Supabase Belum Terhubung
              </h2>
              <p className="text-xs sm:text-sm text-amber-900/80 mt-0.5">
                Aplikasi TiketLoka sudah berjalan penuh, tetapi variabel{" "}
                <code className="font-mono text-xs bg-amber-100 px-1.5 py-0.5 rounded">
                  .env.local
                </code>{" "}
                untuk Supabase belum diisi. Ikuti 3 langkah cepat berikut:
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-amber-950">
              <div className="flex items-start gap-2 rounded-xl bg-white/70 border border-amber-200/70 p-3">
                <FileCode2 className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  1. Jalankan isi file <strong className="font-mono">supabase/schema.sql</strong> di SQL Editor proyek Supabase Anda.
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-xl bg-white/70 border border-amber-200/70 p-3">
                <Terminal className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  2. Salin <strong className="font-mono">.env.example</strong> ke{" "}
                  <strong className="font-mono">.env.local</strong> lalu isi URL & key Supabase, Midtrans, dan n8n.
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-xl bg-white/70 border border-amber-200/70 p-3">
                <Database className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  3. Muat ulang server dev agar data seed event & banner otomatis tampil di halaman ini.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
