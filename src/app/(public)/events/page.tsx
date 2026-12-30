import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getAvailableCities, getPublishedEvents } from "@/lib/queries";
import { EventCatalogClient } from "@/components/public/event-catalog-client";
import { SetupNotice } from "@/components/public/setup-notice";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog Event",
  description:
    "Cari dan filter konser, seminar, konferensi teknologi, olahraga, dan festival di seluruh Indonesia.",
};

export default async function EventsCatalogPage() {
  const [eventsRes, cities] = await Promise.all([
    getPublishedEvents(),
    getAvailableCities(),
  ]);

  return (
    <div className="space-y-8">
      {!eventsRes.configured && <SetupNotice />}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600 mb-1.5">
            Katalog Lengkap
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
            Jelajahi Semua Event
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Temukan jadwal event terbaru dari berbagai kategori dan kota dengan kuota tiket real-time.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-80 rounded-2xl bg-slate-200/70 animate-pulse"
                />
              ))}
            </div>
          }
        >
          <EventCatalogClient initialEvents={eventsRes.data} cities={cities} />
        </Suspense>
      </div>
    </div>
  );
}
