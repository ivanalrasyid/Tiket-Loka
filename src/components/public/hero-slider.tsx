"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import type { HeroBannerRow } from "@/types/database";
import { sanitizeCtaUrl } from "@/lib/format";

const FALLBACK_SLIDE: HeroBannerRow = {
  id: "fallback",
  title: "Temukan Event & Konser Terbaik di Seluruh Indonesia",
  subtitle:
    "Pembelian tiket digital resmi terintegrasi Midtrans Sandbox. Dapatkan E-Ticket QR instan langsung ke email Anda.",
  badge_text: "PLATFORM E-TICKETING MODERN",
  image_url:
    "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1600&q=80",
  cta_label: "Jelajahi Event",
  cta_url: "/events",
  sort_order: 0,
  is_active: true,
  created_at: "",
  updated_at: "",
};

export function HeroSlider({ banners }: { banners: HeroBannerRow[] }) {
  const slides = banners.length > 0 ? banners : [FALLBACK_SLIDE];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  const current = slides[index] ?? slides[0];
  const ctaHref = sanitizeCtaUrl(current.cta_url);

  const prevSlide = () => {
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const nextSlide = () => {
    setIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Sorotan event utama"
    >
      <div className="relative h-[420px] sm:h-[470px] rounded-[28px] overflow-hidden bg-slate-900 shadow-card-hover">
        {slides.map((slide, slideIdx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-700 ${
              slideIdx === index ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.image_url}
              alt={slide.title}
              className="w-full h-full object-cover object-center scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/60 to-slate-950/15" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
          </div>
        ))}

        <div className="relative z-10 h-full flex flex-col justify-end sm:justify-center p-7 sm:p-12 lg:p-16 max-w-2xl">
          {current.badge_text && (
            <span className="inline-flex items-center gap-1.5 self-start px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-bold tracking-wider text-amber-200 uppercase mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              {current.badge_text}
            </span>
          )}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-[1.12] tracking-tight mb-4">
            {current.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-200/95 leading-relaxed mb-7 max-w-xl">
            {current.subtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={ctaHref}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white px-6 py-3 text-sm font-bold shadow-lg shadow-brand-500/25 transition-all"
            >
              {current.cta_label}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/orders"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/25 text-white px-5 py-3 text-sm font-semibold transition-all"
            >
              Cek E-Ticket Saya
            </Link>
          </div>
        </div>

        {slides.length > 1 && (
          <>
            <div className="hidden sm:flex items-center gap-2 absolute right-8 bottom-8 z-20">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Banner sebelumnya"
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Banner berikutnya"
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="absolute left-7 sm:left-12 lg:left-16 bottom-6 sm:bottom-8 z-20 flex items-center gap-2">
              {slides.map((s, dotIdx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setIndex(dotIdx)}
                  aria-label={`Tampilkan slide ${dotIdx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    dotIdx === index
                      ? "w-8 bg-brand-400"
                      : "w-2 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
