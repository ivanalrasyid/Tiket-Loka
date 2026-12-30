import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getPublishedEventBySlug } from "@/lib/queries";
import {
  getMidtransSnapScriptUrl,
  getPublicEnv,
  isMidtransConfigured,
} from "@/lib/env";
import { CheckoutForm } from "@/components/public/checkout-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout Tiket",
  description: "Lengkapi data pembeli dan selesaikan pembayaran tiket melalui Midtrans.",
};

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: event } = await getPublishedEventBySlug(slug);

  if (!event) {
    notFound();
  }

  const publicEnv = getPublicEnv();
  const snapScriptUrl = getMidtransSnapScriptUrl();
  const midtransReady = isMidtransConfigured();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
      <div>
        <Link
          href={`/events/${event.slug}`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Detail Event
        </Link>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-600 mb-1">
          Langkah Pembayaran
        </p>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Checkout Tiket
        </h1>
      </div>

      <CheckoutForm
        event={event}
        midtransClientKey={publicEnv.midtransClientKey}
        midtransSnapScriptUrl={snapScriptUrl}
        midtransConfigured={midtransReady}
      />
    </div>
  );
}
