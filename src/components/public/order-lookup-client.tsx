"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Printer,
  CreditCard,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import type { PublicOrderLookupDTO } from "@/types/database";
import {
  formatCurrencyExact,
  formatDateTimeID,
  formatPaymentType,
} from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { PaymentStatusBadge } from "@/components/ui/badge";
import { ToastBanner } from "@/components/ui/toast-banner";
import { TicketPassCard } from "@/components/public/ticket-pass-card";
import { loadMidtransSnap } from "@/components/public/midtrans-snap";

interface OrderLookupClientProps {
  midtransClientKey: string;
  midtransSnapScriptUrl: string;
}

export function OrderLookupClient({
  midtransClientKey,
  midtransSnapScriptUrl,
}: OrderLookupClientProps) {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";
  const initialEmail = searchParams.get("email") ?? "";

  const [orderCode, setOrderCode] = useState(initialCode);
  const [customerEmail, setCustomerEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [order, setOrder] = useState<PublicOrderLookupDTO | null>(null);

  const performLookup = useCallback(async (code: string, email: string) => {
    setLoading(true);
    setError(null);
    setInfo(null);

    try {
      const response = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_code: code.trim().toUpperCase(),
          customer_email: email.trim().toLowerCase(),
        }),
      });

      const body = (await response.json()) as {
        data?: PublicOrderLookupDTO;
        error?: string;
      };

      if (!response.ok || !body.data) {
        setOrder(null);
        setError(body.error || "Pesanan tidak ditemukan.");
        return;
      }

      setOrder(body.data);
    } catch {
      setError("Gagal menghubungi server. Coba beberapa saat lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode && initialEmail) {
      void performLookup(initialCode, initialEmail);
    }
  }, [initialCode, initialEmail, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(orderCode, customerEmail);
  };

  const handleContinuePayment = async () => {
    if (!order?.midtrans_snap_token) return;
    setError(null);
    try {
      const snap = await loadMidtransSnap(midtransSnapScriptUrl, midtransClientKey);
      snap.pay(order.midtrans_snap_token, {
        onSuccess: () => {
          setInfo("Pembayaran berhasil! Memperbarui status pesanan...");
          setTimeout(() => void performLookup(order.order_code, order.customer_email), 1500);
        },
        onPending: () => {
          setInfo("Menunggu penyelesaian pembayaran dari bank/e-wallet Anda.");
        },
        onError: () => {
          setError("Terjadi kendala saat membuka pembayaran Midtrans.");
        },
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat popup pembayaran Midtrans."
      );
    }
  };

  return (
    <div className="space-y-8">
      <Card className="no-print">
        <CardBody>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4">
              <Input
                label="Kode Pesanan"
                placeholder="Contoh: TKL-SEED-1001A1"
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                required
                className="font-mono"
              />
            </div>
            <div className="md:col-span-5">
              <Input
                type="email"
                label="Email Pembeli"
                placeholder="nama@email.com"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                required
              />
            </div>
            <div className="md:col-span-3">
              <Button
                type="submit"
                size="md"
                isLoading={loading}
                className="w-full h-[42px]"
                leftIcon={<Search className="w-4 h-4" />}
              >
                Cari Pesanan
              </Button>
            </div>
          </form>
          <p className="text-[11px] text-slate-400 mt-3">
            Tip evaluasi data seed: coba kode <code className="font-mono text-slate-600">TKL-SEED-1001A1</code> dengan email{" "}
            <code className="font-mono text-slate-600">raka.pratama@example.com</code>.
          </p>
        </CardBody>
      </Card>

      {error && (
        <ToastBanner tone="error" message={error} onDismiss={() => setError(null)} />
      )}
      {info && (
        <ToastBanner tone="info" message={info} onDismiss={() => setInfo(null)} />
      )}

      {order && (
        <div className="space-y-6 animate-fade-in-up">
          <Card>
            <CardBody className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <p className="text-xs text-slate-500 font-medium">Ringkasan Pesanan</p>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <h2 className="font-mono text-xl font-bold text-slate-900">
                      {order.order_code}
                    </h2>
                    <PaymentStatusBadge status={order.payment_status} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 no-print">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void performLookup(order.order_code, order.customer_email)}
                    isLoading={loading}
                    leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                  >
                    Segarkan Status
                  </Button>
                  {order.payment_status === "PAID" && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => window.print()}
                      leftIcon={<Printer className="w-3.5 h-3.5" />}
                    >
                      Cetak E-Ticket
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
                <div>
                  <p className="text-xs text-slate-400 mb-1">Pemesan</p>
                  <p className="font-semibold text-slate-900">{order.customer_name}</p>
                  <p className="text-xs text-slate-500">{order.customer_email}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Event</p>
                  <p className="font-semibold text-slate-900">
                    {order.event?.title ?? "-"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {order.event?.city ?? ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Metode & Waktu</p>
                  <p className="font-semibold text-slate-900">
                    {formatPaymentType(order.payment_type)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDateTimeID(order.paid_at ?? order.created_at)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Total Pembayaran</p>
                  <p className="text-lg font-extrabold tabular-nums text-brand-600">
                    {formatCurrencyExact(order.total_amount)}
                  </p>
                  <p className="text-xs text-slate-500">{order.quantity} tiket</p>
                </div>
              </div>

              {order.payment_status === "PENDING" && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
                  <div className="text-xs sm:text-sm text-amber-900">
                    <p className="font-bold">Menunggu Pembayaran</p>
                    <p className="text-amber-800/90 mt-0.5">
                      Jika Anda baru saja membayar di Midtrans, klik <strong>Segarkan Status</strong> beberapa detik lagi hingga webhook callback selesai diproses.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {order.midtrans_snap_token && (
                      <Button
                        size="sm"
                        onClick={handleContinuePayment}
                        leftIcon={<CreditCard className="w-3.5 h-3.5" />}
                      >
                        Lanjutkan Bayar
                      </Button>
                    )}
                    {order.midtrans_redirect_url && (
                      <a
                        href={order.midtrans_redirect_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-amber-900 hover:bg-amber-100/50"
                      >
                        Link Midtrans
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {order.payment_status === "PAID" && (
                <div className="flex items-center gap-2.5 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Pembayaran terverifikasi. {order.ticket_codes.length} E-Ticket digital Anda siap digunakan!
                  </span>
                </div>
              )}
            </CardBody>
          </Card>

          {order.payment_status === "PAID" && order.ticket_codes.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                E-Ticket Digital Anda ({order.ticket_codes.length})
              </h3>
              {order.ticket_codes.map((code, idx) => (
                <TicketPassCard
                  key={code}
                  ticketCode={code}
                  orderCode={order.order_code}
                  customerName={order.customer_name}
                  eventTitle={order.event?.title ?? "Event TiketLoka"}
                  venue={order.event?.venue ?? "-"}
                  city={order.event?.city ?? "-"}
                  eventDate={order.event?.event_date ?? order.created_at}
                  category={order.event?.category ?? "Event"}
                  index={idx + 1}
                  total={order.ticket_codes.length}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
