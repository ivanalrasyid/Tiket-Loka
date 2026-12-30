import Link from "next/link";
import { Ticket, Database, CreditCard, Workflow } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300 mt-20 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-brand-500 text-white flex items-center justify-center">
                <Ticket className="w-5 h-5 -rotate-12" />
              </span>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Tiket<span className="text-brand-400">Loka</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400 max-w-sm">
              Platform penemuan event dan tiket digital modern dengan pembayaran
              instan Midtrans Sandbox, database serverless Supabase, dan automasi
              pengiriman E-Ticket berbasis n8n.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300">
                <Database className="w-3.5 h-3.5 text-emerald-400" />
                Supabase
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300">
                <CreditCard className="w-3.5 h-3.5 text-indigo-400" />
                Midtrans Sandbox
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300">
                <Workflow className="w-3.5 h-3.5 text-brand-400" />
                n8n Automation
              </span>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Eksplorasi
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/events" className="hover:text-white transition-colors">
                  Semua Event
                </Link>
              </li>
              <li>
                <Link
                  href="/events?category=Konser%20%26%20Musik"
                  className="hover:text-white transition-colors"
                >
                  Konser & Musik
                </Link>
              </li>
              <li>
                <Link
                  href="/events?category=Teknologi"
                  className="hover:text-white transition-colors"
                >
                  Konferensi Tech
                </Link>
              </li>
              <li>
                <Link
                  href="/events?category=Seminar%20%26%20Workshop"
                  className="hover:text-white transition-colors"
                >
                  Workshop & Seminar
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Layanan
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/orders" className="hover:text-white transition-colors">
                  Cek Pesanan
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  className="hover:text-white transition-colors"
                >
                  Login Admin CMS
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/dashboard"
                  className="hover:text-white transition-colors"
                >
                  Dashboard Transaksi
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Keamanan & Dukungan
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Setiap transaksi diverifikasi menggunakan SHA-512 signature key
              Midtrans dan proteksi Row Level Security pada PostgreSQL Supabase.
            </p>
            <p className="text-xs font-mono text-slate-500">
              Mode: Midtrans Sandbox Ready
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} TiketLoka. Dibangun dengan Next.js App Router & TypeScript.</p>
          <p>End-to-End E-Ticketing & CMS Architecture</p>
        </div>
      </div>
    </footer>
  );
}
