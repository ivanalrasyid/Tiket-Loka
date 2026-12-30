"use client";

import React from "react";
import { Ticket } from "lucide-react";

interface TiketLokaLogoLoaderProps {
  label?: string;
  compact?: boolean;
}

export function TiketLokaLogoLoader({
  label = "Memuat halaman...",
  compact = false,
}: TiketLokaLogoLoaderProps) {
  if (compact) {
    return (
      <div className="inline-flex items-center gap-2.5 rounded-full bg-white/95 border border-slate-200 px-4 py-2 shadow-card backdrop-blur-md">
        <span className="relative w-7 h-7 flex items-center justify-center">
          <span
            className="absolute inset-0 rounded-full animate-ring-spin"
            style={{
              background:
                "conic-gradient(from 0deg, #ff5a36, #4338ca, rgba(255,90,54,0.12), #ff5a36)",
              WebkitMask:
                "radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px))",
              mask: "radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px))",
            }}
          />
          <span className="w-5 h-5 rounded-md bg-slate-900 text-white flex items-center justify-center">
            <Ticket className="w-3 h-3 -rotate-12 text-brand-400" />
          </span>
        </span>
        <span className="text-xs font-extrabold tracking-tight text-slate-900">
          Tiket<span className="text-brand-500">Loka</span>
        </span>
        <span className="text-[11px] font-medium text-slate-500">{label}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-5 select-none">
      <div className="relative w-24 h-24 flex items-center justify-center">
        {/* Soft outer aura */}
        <span className="absolute inset-0 rounded-full bg-brand-500/15 blur-xl animate-drift-glow" />

        {/* Rotating gradient arc */}
        <span
          className="absolute inset-0 rounded-full animate-ring-spin"
          style={{
            background:
              "conic-gradient(from 0deg, #ff5a36 0deg, #ff7456 70deg, #4338ca 160deg, rgba(67,56,202,0.08) 250deg, #ff5a36 360deg)",
            WebkitMask:
              "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px))",
            mask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px))",
          }}
        />

        {/* Animated TiketLoka emblem */}
        <div className="w-16 h-16 rounded-2xl bg-slate-950 text-white flex items-center justify-center shadow-xl shadow-slate-950/25 animate-logo-bob border border-white/10">
          <Ticket className="w-8 h-8 -rotate-12 text-brand-400" />
        </div>
      </div>

      <div className="flex flex-col items-center gap-2.5">
        <p className="text-2xl font-extrabold tracking-tight text-slate-900">
          Tiket<span className="text-brand-500">Loka</span>
        </p>

        {/* Sleek sliding progress bar */}
        <div className="relative w-44 h-1.5 rounded-full bg-slate-200/90 overflow-hidden">
          <span className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-brand-500 via-orange-400 to-indigoBrand-600 animate-loader-sweep" />
        </div>

        <p className="text-xs font-medium text-slate-500">{label}</p>
      </div>
    </div>
  );
}
