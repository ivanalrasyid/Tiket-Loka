"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Calendar,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  ExternalLink,
  Ticket,
} from "lucide-react";
import type { CheckoutResponseDTO, EventRow } from "@/types/database";
import { checkoutSchema, type CheckoutFormInput } from "@/lib/validation";
import {
  formatCurrencyExact,
  formatDateTimeID,
  formatRupiah,
} from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { ToastBanner } from "@/components/ui/toast-banner";
import { loadMidtransSnap } from "@/components/public/midtrans-snap";

interface CheckoutFormProps {
  event: EventRow;
  midtransClientKey: string;
  midtransSnapScriptUrl: string;
  midtransConfigured: boolean;
}

export function CheckoutForm({
  event,
  midtransClientKey,
  midtransSnapScriptUrl,
  midtransConfigured,
}: CheckoutFormProps) {
  const router = useRouter();
  const maxQty = Math.max(1, Math.min(10, event.available_quota));
  const soldOut = event.available_quota <= 0;
  const isFree = event.price === 0;

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<CheckoutResponseDTO | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string>("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      event_id: event.id,
      customer_name: "",
      customer_email: "",
      customer_phone: "",
      quantity: 1,
    },
  });

  const quantity = watch("quantity") || 1;
  const totalAmount = event.price * quantity;

  const redirectToOrder = (orderCode: string, email: string) => {
    router.push(
      `/orders?code=${encodeURIComponent(orderCode)}&email=${encodeURIComponent(email)}`
    );
  };

  const openSnapPopup = async (order: CheckoutResponseDTO, email: string) => {
    if (!order.snap_token) return;
    try {
      const snap = await loadMidtransSnap(midtransSnapScriptUrl, midtransClientKey);
      snap.pay(order.snap_token, {
        onSuccess: () => {
          setInfoMessage("Pembayaran diterima! Mengalihkan ke halaman E-Ticket Anda...");
          redirectToOrder(order.order_code, email);
        },
        onPending: () => {
          setInfoMessage(
            "Instruksi pembayaran sudah dibuat. Mengalihkan ke halaman cek pesanan..."
          );
          redirectToOrder(order.order_code, email);
        },
        onError: () => {
          setSubmitError(
            "Pembayaran gagal diproses oleh Midtrans. Anda dapat mencoba ulang atau memilih metode pembayaran lain."
          );
        },
        onClose: () => {
          setInfoMessage(
            `Jendela pembayaran ditutup. Pesanan ${order.order_code} tersimpan sebagai PENDING — Anda dapat melanjutkan pembayaran kapan saja.`
          );
        },
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Popup Midtrans tidak dapat dimuat. Gunakan tombol halaman pembayaran alternatif di bawah."
      );
    }
  };

  const onSubmit = async (values: CheckoutFormInput) => {
    setSubmitError(null);
    setInfoMessage(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const body = (await response.json()) as {
        data?: CheckoutResponseDTO;
        error?: string;
      };

      if (!response.ok || !body.data) {
        setSubmitError(body.error || "Gagal memproses pesanan. Silakan coba kembali.");
        return;
      }

      const order = body.data;
      setPendingEmail(values.customer_email);

      if (order.is_free || order.payment_status === "PAID") {
        setInfoMessage("Registrasi tiket gratis berhasil! Membuka E-Ticket Anda...");
        redirectToOrder(order.order_code, values.customer_email);
        return;
      }

      setPendingOrder(order);
      await openSnapPopup(order, values.customer_email);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Koneksi ke server gagal. Pastikan server sedang berjalan."
      );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 space-y-6">
        {!isFree && !midtransConfigured && (
          <ToastBanner
            tone="warning"
            message="Midtrans Sandbox belum dikonfigurasi pada .env.local (MIDTRANS_SERVER_KEY & NEXT_PUBLIC_MIDTRANS_CLIENT_KEY). Checkout berbayar memerlukan kunci Sandbox aktif."
          />
        )}

        {submitError && (
          <ToastBanner
            tone="error"
            message={submitError}
            onDismiss={() => setSubmitError(null)}
          />
        )}

        {infoMessage && (
          <ToastBanner
            tone="info"
            message={infoMessage}
            onDismiss={() => setInfoMessage(null)}
          />
        )}

        <Card>
          <CardBody className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Data Pemesan</h2>
              <p className="text-xs text-slate-500 mt-1">
                E-Ticket QR dan invoice pembayaran akan dikirim otomatis ke email ini.
              </p>
            </div>

            <form id="checkout-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <input type="hidden" {...register("event_id")} />

              <Input
                label="Nama Lengkap Sesuai Identitas"
                placeholder="Contoh: Raka Pratama"
                required
                error={errors.customer_name?.message}
                {...register("customer_name")}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  type="email"
                  label="Alamat Email Aktif"
                  placeholder="nama@email.com"
                  required
                  error={errors.customer_email?.message}
                  {...register("customer_email")}
                />

                <Input
                  type="tel"
                  label="Nomor WhatsApp / HP"
                  placeholder="081234567890"
                  required
                  error={errors.customer_phone?.message}
                  {...register("customer_phone")}
                />
              </div>

              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Jumlah Tiket (maks. {maxQty} tiket)
                </label>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">Tiket Reguler</p>
                    <p className="text-xs text-slate-500">
                      {formatRupiah(event.price)} / tiket • Tersisa {event.available_quota}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={quantity <= 1 || soldOut}
                      onClick={() =>
                        setValue("quantity", Math.max(1, quantity - 1), {
                          shouldValidate: true,
                        })
                      }
                      aria-label="Kurangi jumlah tiket"
                      className="w-9 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center text-base font-extrabold tabular-nums text-slate-900">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      disabled={quantity >= maxQty || soldOut}
                      onClick={() =>
                        setValue("quantity", Math.min(maxQty, quantity + 1), {
                          shouldValidate: true,
                        })
                      }
                      aria-label="Tambah jumlah tiket"
                      className="w-9 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {errors.quantity && (
                  <p className="text-xs font-medium text-red-600 mt-1">
                    {errors.quantity.message}
                  </p>
                )}
              </div>

              {pendingOrder && pendingOrder.snap_token && (
                <div className="rounded-xl border border-indigoBrand-100 bg-indigoBrand-50 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-indigoBrand-700">
                        Pesanan Dibuat
                      </p>
                      <p className="font-mono text-sm font-bold text-slate-900 mt-0.5">
                        {pendingOrder.order_code}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="indigo"
                      size="sm"
                      onClick={() => openSnapPopup(pendingOrder, pendingEmail)}
                      leftIcon={<CreditCard className="w-3.5 h-3.5" />}
                    >
                      Buka Popup Bayar
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {pendingOrder.redirect_url && (
                      <a
                        href={pendingOrder.redirect_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-indigoBrand-700 hover:underline"
                      >
                        Buka di tab baru
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => redirectToOrder(pendingOrder.order_code, pendingEmail)}
                      className="font-semibold text-slate-700 hover:underline"
                    >
                      Lihat Status Pesanan →
                    </button>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={soldOut}
                isLoading={isSubmitting}
                className="w-full"
                leftIcon={
                  isFree ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <CreditCard className="w-4 h-4" />
                  )
                }
              >
                {soldOut
                  ? "Tiket Habis Terjual"
                  : isFree
                  ? "Daftar & Dapatkan E-Ticket Gratis"
                  : `Bayar ${formatCurrencyExact(totalAmount)} via Midtrans`}
              </Button>
            </form>
          </CardBody>
        </Card>

        <div className="flex items-start gap-3 px-4 py-3.5 rounded-2xl bg-slate-100/90 border border-slate-200 text-xs text-slate-600">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Pembayaran diproses aman melalui{" "}
            <strong className="text-slate-900">Midtrans Snap (QRIS, Virtual Account, GoPay, Kartu)</strong>.
            Harga dihitung ulang di server untuk mencegah manipulasi transaksi, dan status
            otomatis berubah menjadi <strong>Lunas</strong> lewat webhook callback.
          </p>
        </div>
      </div>

      <aside className="lg:col-span-5 lg:sticky lg:top-24">
        <Card className="overflow-hidden">
          <div className="relative h-40 bg-gradient-to-br from-slate-900 to-indigoBrand-700">
            {event.banner_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={event.banner_url}
                alt={event.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/60">
                <Ticket className="w-10 h-10" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-bold text-slate-900">
              {event.category}
            </span>
          </div>

          <CardBody className="space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-900 leading-snug">
                {event.title}
              </h3>
              <div className="mt-3 space-y-2 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-brand-500 shrink-0" />
                  <span>{formatDateTimeID(event.event_date)}</span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-indigoBrand-600 shrink-0" />
                  <span>
                    {event.venue}, {event.city}
                  </span>
                </p>
              </div>
            </div>

            <div className="border-t border-dashed border-slate-200 pt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  Harga Tiket ({quantity}×)
                </span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {formatCurrencyExact(totalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Biaya Layanan</span>
                <span className="font-semibold text-emerald-600">Rp0</span>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                <span className="font-bold text-slate-900">Total Pembayaran</span>
                <span className="text-xl font-extrabold tabular-nums text-brand-600">
                  {formatRupiah(totalAmount)}
                </span>
              </div>
            </div>
          </CardBody>
        </Card>
      </aside>
    </div>
  );
}
