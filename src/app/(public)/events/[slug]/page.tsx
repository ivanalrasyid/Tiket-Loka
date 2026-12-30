import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Building2,
  ShieldCheck,
  Ticket,
  ArrowRight,
  Clock,
} from "lucide-react";
import { getPublishedEventBySlug, getPublishedEvents } from "@/lib/queries";
import {
  formatDateID,
  formatDateTimeID,
  formatNumberID,
  formatRupiah,
} from "@/lib/format";
import { Card, CardBody } from "@/components/ui/card";
import { EventCard } from "@/components/public/event-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { data: event } = await getPublishedEventBySlug(slug);
  if (!event) {
    return { title: "Event Tidak Ditemukan" };
  }
  return {
    title: event.title,
    description: event.short_description,
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: event } = await getPublishedEventBySlug(slug);

  if (!event) {
    notFound();
  }

  const relatedRes = await getPublishedEvents({ category: event.category });
  const relatedEvents = relatedRes.data
    .filter((item) => item.id !== event.id)
    .slice(0, 3);

  const soldOut = event.available_quota <= 0;
  const soldCount = Math.max(0, event.total_quota - event.available_quota);
  const soldPercent =
    event.total_quota > 0
      ? Math.min(100, Math.round((soldCount / event.total_quota) * 100))
      : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-12">
      <div>
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog Event
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Event Content */}
          <div className="lg:col-span-8 space-y-6">
            <div className="relative aspect-[16/9] rounded-[28px] overflow-hidden bg-gradient-to-br from-slate-900 via-indigoBrand-700 to-brand-600 shadow-card-hover">
              {event.banner_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={event.banner_url}
                  alt={event.title}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white/60">
                  <Ticket className="w-16 h-16 -rotate-12" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
              <div className="absolute top-5 left-5 flex flex-wrap gap-2">
                <span className="px-3 py-1.5 rounded-full bg-white/95 text-xs font-bold text-slate-900 shadow-sm">
                  {event.category}
                </span>
                {event.is_featured && (
                  <span className="px-3 py-1.5 rounded-full bg-brand-500 text-white text-xs font-bold shadow-sm">
                    Event Unggulan
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
                {event.title}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed">
                {event.short_description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-white border border-slate-200/90">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div className="text-sm">
                    <p className="text-xs font-medium text-slate-400">Tanggal & Waktu</p>
                    <p className="font-bold text-slate-900 mt-0.5">
                      {formatDateID(event.event_date)}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDateTimeID(event.event_date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 rounded-2xl bg-white border border-slate-200/90">
                  <div className="w-10 h-10 rounded-xl bg-indigoBrand-50 text-indigoBrand-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="text-sm">
                    <p className="text-xs font-medium text-slate-400">Lokasi Venue</p>
                    <p className="font-bold text-slate-900 mt-0.5">{event.venue}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{event.city}</p>
                  </div>
                </div>
              </div>
            </div>

            <Card>
              <CardBody className="space-y-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Deskripsi & Informasi Lengkap
                </h2>
                <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {event.description}
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center gap-3 text-sm">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Diselenggarakan oleh</p>
                    <p className="font-bold text-slate-900">{event.organizer_name}</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Sticky Ticket Box */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <Card className="overflow-hidden">
              <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Harga Tiket
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    soldOut
                      ? "bg-red-500/20 text-red-300"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {soldOut ? "Habis" : "Tersedia"}
                </span>
              </div>

              <CardBody className="space-y-5">
                <div>
                  <p
                    className={`text-3xl font-extrabold tabular-nums ${
                      event.price === 0 ? "text-emerald-600" : "text-slate-900"
                    }`}
                  >
                    {formatRupiah(event.price)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Per tiket reguler · sudah termasuk E-Ticket QR
                  </p>
                </div>

                <div className="space-y-2 rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                      <Users className="w-3.5 h-3.5 text-indigoBrand-600" />
                      Ketersediaan Kuota
                    </span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {formatNumberID(event.available_quota)} /{" "}
                      {formatNumberID(event.total_quota)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        soldPercent >= 90 ? "bg-red-500" : "bg-brand-500"
                      }`}
                      style={{ width: `${Math.max(4, soldPercent)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {formatNumberID(soldCount)} tiket sudah terpesan
                  </p>
                </div>

                {soldOut ? (
                  <button
                    type="button"
                    disabled
                    className="w-full h-12 rounded-xl bg-slate-200 text-slate-500 text-sm font-bold cursor-not-allowed"
                  >
                    Tiket Habis Terjual
                  </button>
                ) : (
                  <Link
                    href={`/checkout/${event.slug}`}
                    className="w-full h-12 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-brand-500/20 transition-all"
                  >
                    Beli Tiket Sekarang
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}

                <div className="flex items-start gap-2.5 text-xs text-slate-500 pt-2 border-t border-slate-100">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Pembayaran instan & aman melalui Midtrans Sandbox. Tiket langsung
                    terkirim setelah pembayaran terkonfirmasi.
                  </span>
                </div>
              </CardBody>
            </Card>
          </aside>
        </div>
      </div>

      {relatedEvents.length > 0 && (
        <section className="pt-6 border-t border-slate-200/80 space-y-6">
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-extrabold text-slate-900">
              Event Serupa di Kategori {event.category}
            </h2>
            <Link
              href={`/events?category=${encodeURIComponent(event.category)}`}
              className="text-sm font-semibold text-brand-600 hover:underline"
            >
              Lihat lainnya
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedEvents.map((rel) => (
              <EventCard key={rel.id} event={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
