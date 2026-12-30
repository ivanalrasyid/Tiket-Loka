"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { EVENT_CATEGORIES, type EventRow } from "@/types/database";
import { EventCard } from "@/components/public/event-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export function EventCatalogClient({
  initialEvents,
  cities,
}: {
  initialEvents: EventRow[];
  cities: string[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [category, setCategory] = useState(searchParams.get("category") ?? "Semua");
  const [city, setCity] = useState(searchParams.get("city") ?? "Semua");
  const [sort, setSort] = useState<"date_asc" | "price_asc" | "price_desc" | "newest">(
    (searchParams.get("sort") as "date_asc" | "price_asc" | "price_desc" | "newest") ||
      "date_asc"
  );

  const syncUrl = (next: {
    search?: string;
    category?: string;
    city?: string;
    sort?: string;
  }) => {
    const params = new URLSearchParams();
    const s = next.search ?? search;
    const c = next.category ?? category;
    const ct = next.city ?? city;
    const sr = next.sort ?? sort;

    if (s.trim()) params.set("search", s.trim());
    if (c && c !== "Semua") params.set("category", c);
    if (ct && ct !== "Semua") params.set("city", ct);
    if (sr && sr !== "date_asc") params.set("sort", sr);

    const qs = params.toString();
    router.replace(qs ? `/events?${qs}` : "/events", { scroll: false });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = initialEvents.filter((ev) => {
      if (category !== "Semua" && ev.category !== category) return false;
      if (city !== "Semua" && ev.city.toLowerCase() !== city.toLowerCase()) return false;
      if (q) {
        const haystack = `${ev.title} ${ev.city} ${ev.venue} ${ev.category} ${ev.short_description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...result];
    switch (sort) {
      case "price_asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        sorted.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        break;
      default:
        sorted.sort(
          (a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime()
        );
        break;
    }
    return sorted;
  }, [initialEvents, search, category, city, sort]);

  const hasFilters = search.trim() !== "" || category !== "Semua" || city !== "Semua";

  const resetFilters = () => {
    setSearch("");
    setCategory("Semua");
    setCity("Semua");
    setSort("date_asc");
    router.replace("/events", { scroll: false });
  };

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-card space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                syncUrl({ search: e.target.value });
              }}
              placeholder="Cari konser, seminar, venue, atau kota..."
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={city}
              aria-label="Filter kota"
              onChange={(e) => {
                setCity(e.target.value);
                syncUrl({ city: e.target.value });
              }}
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            >
              <option value="Semua">Semua Kota</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sort}
              aria-label="Urutkan event"
              onChange={(e) => {
                const value = e.target.value as
                  | "date_asc"
                  | "price_asc"
                  | "price_desc"
                  | "newest";
                setSort(value);
                syncUrl({ sort: value });
              }}
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            >
              <option value="date_asc">Jadwal Terdekat</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
              <option value="newest">Terbaru Ditambahkan</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {["Semua", ...EVENT_CATEGORIES].map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  syncUrl({ category: cat });
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                  active
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-slate-600">
          Menampilkan{" "}
          <span className="font-bold text-slate-900 tabular-nums">
            {filtered.length}
          </span>{" "}
          event tersedia
        </p>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            leftIcon={<X className="w-3.5 h-3.5" />}
          >
            Reset Filter
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal className="w-6 h-6" />}
          title="Event yang dicari belum ditemukan"
          description="Coba ubah kata kunci pencarian, kategori, atau pilih opsi Semua Kota untuk melihat event lainnya."
          action={
            hasFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Reset Semua Filter
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
