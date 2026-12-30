"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Calendar, MapPin, Ticket, ArrowUpRight } from "lucide-react";
import type { EventRow } from "@/types/database";
import { formatRupiah, formatShortDateID } from "@/lib/format";

export function EventCard({ event }: { event: EventRow }) {
  const [imgError, setImgError] = useState(false);
  const soldOut = event.available_quota <= 0;
  const lowStock = !soldOut && event.available_quota <= 15;

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group flex flex-col h-full bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200"
    >
      <div className="relative aspect-[16/10] bg-gradient-to-br from-slate-900 via-indigoBrand-700 to-brand-600 overflow-hidden">
        {event.banner_url && !imgError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.banner_url}
            alt={event.title}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/80">
            <Ticket className="w-12 h-12 -rotate-12 opacity-60" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-sm text-[11px] font-bold text-slate-900 shadow-sm">
            {event.category}
          </span>
          {event.is_featured && (
            <span className="px-2.5 py-1 rounded-full bg-brand-500 text-white text-[11px] font-bold shadow-sm">
              Unggulan
            </span>
          )}
        </div>

        {soldOut ? (
          <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-red-600 text-white text-[11px] font-bold">
            Habis Terjual
          </span>
        ) : lowStock ? (
          <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-amber-500 text-white text-[11px] font-bold">
            Sisa {event.available_quota} tiket
          </span>
        ) : null}
      </div>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center gap-3 text-xs text-slate-500 font-medium mb-2.5">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-brand-500" />
            {formatShortDateID(event.event_date)}
          </span>
          <span className="text-slate-300">•</span>
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-indigoBrand-600 shrink-0" />
            <span className="truncate">{event.city}</span>
          </span>
        </div>

        <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-brand-600 transition-colors mb-2">
          {event.title}
        </h3>
        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-4">
          {event.short_description}
        </p>

        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] text-slate-400 font-medium">Mulai dari</p>
            <p
              className={`text-base font-extrabold tabular-nums ${
                event.price === 0 ? "text-emerald-600" : "text-slate-900"
              }`}
            >
              {formatRupiah(event.price)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 group-hover:bg-slate-900 text-slate-700 group-hover:text-white text-xs font-semibold transition-colors">
            Detail
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
