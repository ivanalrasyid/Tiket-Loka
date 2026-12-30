"use client";

export interface MidtransSnapCallbacks {
  onSuccess?: (result: Record<string, unknown>) => void;
  onPending?: (result: Record<string, unknown>) => void;
  onError?: (result: Record<string, unknown>) => void;
  onClose?: () => void;
}

interface MidtransSnapGlobal {
  pay: (snapToken: string, callbacks?: MidtransSnapCallbacks) => void;
}

declare global {
  interface Window {
    snap?: MidtransSnapGlobal;
  }
}

let snapScriptPromise: Promise<MidtransSnapGlobal> | null = null;

export function loadMidtransSnap(
  scriptUrl: string,
  clientKey: string
): Promise<MidtransSnapGlobal> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Snap hanya dapat dimuat di browser."));
  }

  if (window.snap) {
    return Promise.resolve(window.snap);
  }

  if (snapScriptPromise) {
    return snapScriptPromise;
  }

  snapScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-tiketloka-snap="true"]`
    );

    if (existing) {
      existing.addEventListener("load", () => {
        if (window.snap) resolve(window.snap);
        else reject(new Error("Midtrans Snap gagal diinisialisasi."));
      });
      existing.addEventListener("error", () => {
        snapScriptPromise = null;
        reject(new Error("Gagal memuat script Midtrans Snap."));
      });
      return;
    }

    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;
    script.setAttribute("data-client-key", clientKey);
    script.setAttribute("data-tiketloka-snap", "true");

    script.onload = () => {
      if (window.snap) {
        resolve(window.snap);
      } else {
        snapScriptPromise = null;
        reject(new Error("Midtrans Snap gagal diinisialisasi."));
      }
    };

    script.onerror = () => {
      snapScriptPromise = null;
      reject(new Error("Gagal memuat Midtrans Snap. Periksa koneksi atau Client Key."));
    };

    document.body.appendChild(script);
  });

  return snapScriptPromise;
}
