import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getMidtransSnapScriptUrl, getPublicEnv } from "@/lib/env";
import { OrderLookupClient } from "@/components/public/order-lookup-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cek Pesanan & E-Ticket",
  description:
    "Lacak status pembayaran Midtrans dan unduh atau cetak E-Ticket QR digital Anda.",
};

export default function OrdersLookupPage() {
  const publicEnv = getPublicEnv();
  const snapScriptUrl = getMidtransSnapScriptUrl();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
      <div className="no-print">
        <p className="text-xs font-bold uppercase tracking-widest text-indigoBrand-600 mb-1.5">
          Portal Pembeli
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
          Cek Pesanan & E-Ticket
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Masukkan kode pesanan dan email yang digunakan saat checkout untuk melihat status pembayaran atau mencetak E-Ticket QR Anda.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-40 rounded-2xl bg-slate-200/70 animate-pulse" />
        }
      >
        <OrderLookupClient
          midtransClientKey={publicEnv.midtransClientKey}
          midtransSnapScriptUrl={snapScriptUrl}
        />
      </Suspense>
    </div>
  );
}
