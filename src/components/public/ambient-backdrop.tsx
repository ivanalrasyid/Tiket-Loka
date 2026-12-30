import React from "react";
import { Sparkles } from "lucide-react";

/**
 * Static, zero-lag transparent PNG 3D Blender/Pixar-style concert characters
 * floating seamlessly in the left and right margins on wide desktop viewports
 * (1520px+ / 1920px+). Real alpha-channel cutouts blend directly into the page
 * background with zero white box, zero frame, and zero continuous animation lag.
 */
export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden no-print"
    >
      {/* Subtle static ambient washes */}
      <div className="hidden md:block absolute -left-36 top-24 w-[440px] h-[440px] rounded-full bg-brand-100/55 blur-3xl opacity-75" />
      <div className="hidden md:block absolute -right-36 top-44 w-[460px] h-[460px] rounded-full bg-indigoBrand-100/75 blur-3xl opacity-75" />
      <div className="hidden lg:block absolute -left-24 bottom-10 w-[360px] h-[360px] rounded-full bg-amber-100/50 blur-3xl opacity-65" />
      <div className="hidden lg:block absolute -right-24 bottom-8 w-[380px] h-[380px] rounded-full bg-brand-100/50 blur-3xl opacity-60" />

      {/* Subtle architectural dot pattern along outer margins */}
      <div className="absolute inset-0 bg-grid-subtle opacity-35 [mask-image:radial-gradient(ellipse_at_center,transparent_45%,black_96%)]" />

      {/* ===================== LEFT MARGIN: Transparent 3D Concert Cast ===================== */}
      <div className="hidden min-[1520px]:block fixed left-0 top-16 bottom-0 w-[calc((100vw-80rem)/2)] max-w-[320px]">
        {/* Top-left (medium): Acoustic singer with microphone & coral scarf */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/character-singer.png"
          alt=""
          loading="eager"
          decoding="async"
          className="absolute top-6 left-7 w-[142px] h-auto -rotate-6 drop-shadow-[0_14px_22px_rgba(15,23,42,0.12)]"
        />

        {/* Mid-left (hero large): Cheering fan raising coral lightstick */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/character-cheer.png"
          alt=""
          loading="eager"
          decoding="async"
          className="absolute top-[33%] right-4 w-[212px] h-auto rotate-2 drop-shadow-[0_18px_28px_rgba(15,23,42,0.14)]"
        />

        {/* Bottom-left (small accent): Dancing fan waving indigo & coral lightsticks */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/character-dance.png"
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute bottom-5 left-10 w-[132px] h-auto -rotate-3 scale-x-[-1] drop-shadow-[0_14px_22px_rgba(15,23,42,0.12)]"
        />

        {/* Subtle static sparkle & confetti dots */}
        <Sparkles className="absolute top-[25%] right-10 w-5 h-5 text-brand-400/75" strokeWidth={1.8} />
        <Sparkles className="absolute bottom-[29%] left-8 w-4 h-4 text-amber-400/80" strokeWidth={2} />
        <span className="absolute top-[20%] left-8 w-2.5 h-2.5 rounded-full bg-brand-400/65" />
        <span className="absolute top-[63%] left-10 w-2 h-2 rounded-full bg-indigoBrand-500/55" />
        <span className="absolute bottom-[16%] right-10 w-2.5 h-2.5 rounded-sm rotate-45 bg-amber-400/60" />
      </div>

      {/* ===================== RIGHT MARGIN: Transparent 3D Festival Cast ===================== */}
      <div className="hidden min-[1520px]:block fixed right-0 top-16 bottom-0 w-[calc((100vw-80rem)/2)] max-w-[320px]">
        {/* Top-right (hero large): Dancing woman with glowing indigo & coral lightsticks */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/character-dance.png"
          alt=""
          loading="eager"
          decoding="async"
          className="absolute top-6 right-8 w-[184px] h-auto rotate-3 drop-shadow-[0_18px_26px_rgba(15,23,42,0.14)]"
        />

        {/* Mid-right (medium): Cool festival-goer showing golden mobile ticket pass */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/character-ticket.png"
          alt=""
          loading="eager"
          decoding="async"
          className="absolute top-[37%] left-5 w-[170px] h-auto -rotate-3 drop-shadow-[0_16px_24px_rgba(15,23,42,0.13)]"
        />

        {/* Bottom-right (small accent): Singing acoustic star mirrored */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/character-singer.png"
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute bottom-5 right-9 w-[128px] h-auto rotate-6 scale-x-[-1] drop-shadow-[0_14px_22px_rgba(15,23,42,0.12)]"
        />

        {/* Subtle static sparkle & confetti dots */}
        <Sparkles className="absolute top-[31%] left-10 w-5 h-5 text-indigoBrand-500/65" strokeWidth={1.8} />
        <Sparkles className="absolute bottom-[30%] right-8 w-4 h-4 text-brand-400/75" strokeWidth={2} />
        <span className="absolute top-[16%] left-12 w-2.5 h-2.5 rounded-full bg-indigoBrand-500/50" />
        <span className="absolute top-[65%] right-10 w-2 h-2 rounded-full bg-emerald-400/70" />
        <span className="absolute bottom-[18%] left-12 w-2.5 h-2.5 rounded-sm rotate-45 bg-brand-400/60" />
      </div>
    </div>
  );
}
