"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { TiketLokaLogoLoader } from "@/components/ui/tiketloka-loader";

const MIN_VISIBLE_MS = 320;
const MAX_VISIBLE_MS = 6000;

export function NavigationLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [visible, setVisible] = useState(false);
  const shownAtRef = useRef<number>(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRouteKeyRef = useRef<string>(routeKey);

  const clearTimers = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const hideLoader = useCallback(() => {
    if (!shownAtRef.current) {
      setVisible(false);
      return;
    }
    const elapsed = Date.now() - shownAtRef.current;
    const remaining = Math.max(0, MIN_VISIBLE_MS - elapsed);

    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setVisible(false);
      shownAtRef.current = 0;
      clearTimers();
    }, remaining);
  }, [clearTimers]);

  const showLoader = useCallback(() => {
    clearTimers();
    shownAtRef.current = Date.now();
    setVisible(true);

    // Safety guard so overlay can never stick if navigation is cancelled
    safetyTimerRef.current = setTimeout(() => {
      setVisible(false);
      shownAtRef.current = 0;
    }, MAX_VISIBLE_MS);
  }, [clearTimers]);

  // Hide when route or query params change
  useEffect(() => {
    if (lastRouteKeyRef.current !== routeKey) {
      lastRouteKeyRef.current = routeKey;
      hideLoader();
    }
  }, [routeKey, hideLoader]);

  // Intercept internal anchor clicks globally across public & admin routes
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;

      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("data-no-loader") === "true"
      ) {
        return;
      }

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:") ||
        rawHref.startsWith("javascript:")
      ) {
        return;
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;

      const currentUrl = new URL(window.location.href);
      const isSameRoute =
        nextUrl.pathname === currentUrl.pathname &&
        nextUrl.search === currentUrl.search;

      if (isSameRoute) return;

      showLoader();
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      clearTimers();
    };
  }, [showLoader, clearTimers]);

  return (
    <div
      aria-live="polite"
      aria-hidden={!visible}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-surface-canvas/85 backdrop-blur-md transition-opacity duration-200 no-print ${
        visible
          ? "opacity-100 pointer-events-auto"
          : "opacity-0 pointer-events-none"
      }`}
    >
      <TiketLokaLogoLoader label="Menyiapkan halaman terbaik untukmu..." />
    </div>
  );
}
