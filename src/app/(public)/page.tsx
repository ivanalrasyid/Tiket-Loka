import Link from "next/link";
import {
  ArrowRight,
  Music,
  Cpu,
  GraduationCap,
  Trophy,
  Palette,
  Theater,
  Search,
  CreditCard,
  QrCode,
  Workflow,
  ShieldCheck,
  Database,
  Zap,
} from "lucide-react";
import { getActiveHeroBanners, getPublishedEvents } from "@/lib/queries";
import { HeroSlider } from "@/components/public/hero-slider";
import { EventCard } from "@/components/public/event-card";
import { SetupNotice } from "@/components/public/setup-notice";
import { EmptyState } from "@/components/ui/empty-state";
import type { EventCategory } from "@/types/database";

export const dynamic = "force-dynamic";

const CATEGORY_CARDS: Array<{
  name: EventCategory;
  desc: string;
  icon: React.ReactNode;
  tint: string;
}> = [
  {
    name: "Konser & Musik",
    desc: "Festival, tur akustik & live show",
    icon: <Music className="w-5 h-5" />,
    tint: "bg-rose-50 text-rose-600",
  },
  {
    name: "Teknologi",
    desc: "Konferensi AI, cloud & dev",
    icon: <Cpu className="w-5 h-5" />,
    tint: "bg-indigoBrand-50 text-indigoBrand-600",
  },
  {
    name: "Seminar & Workshop",
    desc: "Belajar langsung dari praktisi",
    icon: <GraduationCap className="w-5 h-5" />,
    tint: "bg-amber-50 text-amber-700",
  },
  {
    name: "Olahraga",
    desc: "Marathon, fun run & turnamen",
    icon: <Trophy className="w-5 h-5" />,
    tint: "bg-emerald-50 text-emerald-700",
  },
  {
    name: "Festival & Budaya",
    desc: "Kuliner Nusantara & seni lokal",
    icon: <Palette className="w-5 h-5" />,
    tint: "bg-brand-50 text-brand-600",
  },
  {
    name: "Komedi & Teater",
    desc: "Stand-up show & panggung seni",
    icon: <Theater className="w-5 h-5" />,
    tint: "bg-sky-50 text-sky-700",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Pilih Event & Jumlah Tiket",
    desc: "Jelajahi konser, seminar, atau festival. Sisa kuota tampil real-time langsung dari PostgreSQL Supabase.",
    icon: <Search className="w-5 h-5 text-brand-500" />,
  },
  {
    step: "02",
    title: "Bayar Instan via Midtrans",
    desc: "Checkout lewat popup Midtrans Snap (QRIS, VA, GoPay, Kartu). Status lunas terverifikasi otomatis via webhook SHA-512.",
    icon: <CreditCard className="w-5 h-5 text-indigoBrand-600" />,
  },
  {
    step: "03",
    title: "E-Ticket & Automasi n8n",
    desc: "Begitu PAID, kuota berkurang atomik, E-Ticket QR terbit, dan n8n otomatis mengirim email invoice, log Sheets & alert Telegram.",
    icon: <QrCode className="w-5 h-5 text-emerald-600" />,
  },
];

export default async function HomePage() {
  const [bannersRes, eventsRes] = await Promise.all([
    getActiveHeroBanners(),
    getPublishedEvents(),
  ]);

  const events = eventsRes.data;
  const featuredEvents = events.filter((e) => e.is_featured).slice(0, 3);
  const upcomingEvents = events.slice(0, 6);

  return (
    <div className="space-y-16 sm:space-y-20">
      {!bannersRes.configured && <SetupNotice />}

      <HeroSlider banners={bannersRes.data} />

      {/* Category Shortcuts */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600 mb-1">
              Kategori Populer
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Pilih Pengalaman Favoritmu
            </h2>
          </div>
          <Link
            href="/events"
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-brand-600 transition-colors"
          >
            Lihat semua
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {CATEGORY_CARDS.map((cat) => (
            <Link
              key={cat.name}
              href={`/events?category=${encodeURIComponent(cat.name)}`}
              className="group bg-white border border-slate-200/90 rounded-2xl p-4 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all"
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${cat.tint} group-hover:scale-105 transition-transform`}
              >
                {cat.icon}
              </div>
              <h3 className="text-sm font-bold text-slate-900 leading-tight mb-1">
                {cat.name}
              </h3>
              <p className="text-[11px] text-slate-500 leading-snug">{cat.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Events */}
      {featuredEvents.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-indigoBrand-600 mb-1">
                Kurasi Editor
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Event Unggulan Minggu Ini
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              Eksplorasi katalog
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600 mb-1">
              Jadwal Terdekat
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Jangan Sampai Kehabisan Tiket
            </h2>
          </div>
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-sm"
          >
            Semua Event ({events.length})
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {eventsRes.error ? (
          <EmptyState
            icon={<Database className="w-6 h-6" />}
            title="Gagal memuat katalog event"
            description={eventsRes.error}
          />
        ) : upcomingEvents.length === 0 ? (
          <EmptyState
            icon={<Search className="w-6 h-6" />}
            title="Belum ada event dipublikasikan"
            description={
              bannersRes.configured
                ? "Tambahkan event pertama melalui CMS Admin Panel lalu ubah statusnya ke Published."
                : "Hubungkan Supabase dan jalankan supabase/schema.sql untuk memuat 8 contoh event awal."
            }
            action={
              <Link
                href="/admin/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-800"
              >
                Buka Admin CMS
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        )}
      </section>

      {/* End-to-End Flow Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[28px] bg-white border border-slate-200/90 p-7 sm:p-12 shadow-card bg-grid-subtle">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-indigoBrand-600 mb-2">
              Alur Transaksi End-to-End
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
              Dari Klik Beli hingga E-Ticket QR Masuk Email Secara Otomatis
            </h2>
            <p className="text-sm text-slate-600">
              Dirancang dengan arsitektur full-stack modular yang siap diuji pada mode Midtrans Sandbox dan workflow n8n.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                    {item.icon}
                  </span>
                  <span className="font-mono text-2xl font-bold text-slate-200">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 pt-8 border-t border-slate-200/80 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-slate-900">Verifikasi SHA-512</p>
                <p className="text-slate-500">Validasi webhook aman</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Database className="w-5 h-5 text-indigoBrand-600 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-slate-900">PostgreSQL RLS</p>
                <p className="text-slate-500">Kuota atomik anti-oversell</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Workflow className="w-5 h-5 text-brand-500 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-slate-900">Integrasi n8n</p>
                <p className="text-slate-500">Email, Sheets & Telegram</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Zap className="w-5 h-5 text-amber-500 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-slate-900">E-Ticket Instan</p>
                <p className="text-slate-500">Kode QR unik siap scan</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[28px] bg-slate-950 text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6 overflow-hidden relative">
          <div className="max-w-xl space-y-2 relative z-10">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-400">
              Untuk Penyelenggara Event
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Kelola Event, Banner & Pantau Pesanan dari Satu CMS Admin
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Unggah poster langsung ke Supabase Storage, pantau grafik revenue, dan kirim ulang notifikasi n8n hanya dengan satu klik.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 relative z-10 shrink-0">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-500 hover:bg-brand-600 px-6 py-3 text-sm font-bold text-white transition-colors"
            >
              Beli Tiket Sekarang
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-6 py-3 text-sm font-semibold text-white transition-colors"
            >
              Masuk CMS Admin
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
