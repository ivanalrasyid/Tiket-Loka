import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Wallet,
  Ticket,
  CalendarCheck2,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Workflow,
} from "lucide-react";
import { getAdminDashboardStats } from "@/lib/queries";
import {
  isMidtransConfigured,
  isN8nConfigured,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/env";
import {
  formatCurrencyExact,
  formatDateTimeID,
  formatNumberID,
  formatPaymentType,
} from "@/lib/format";
import { StatCard } from "@/components/admin/stat-card";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { N8nStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";
import { TableContainer, TableHead, Td, Th, Tr } from "@/components/ui/table";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard Admin",
};

export default async function AdminDashboardPage() {
  const stats = await getAdminDashboardStats();

  const integrations = [
    {
      label: "Supabase DB & Auth",
      ok: isSupabaseConfigured() && isSupabaseAdminConfigured(),
      note: isSupabaseAdminConfigured()
        ? "Client & service_role aktif"
        : "Periksa SUPABASE_SERVICE_ROLE_KEY",
    },
    {
      label: "Midtrans Sandbox",
      ok: isMidtransConfigured(),
      note: isMidtransConfigured()
        ? "Snap API siap menerima transaksi"
        : "Isi Server & Client Key Sandbox",
    },
    {
      label: "n8n Webhook",
      ok: isN8nConfigured(),
      note: isN8nConfigured()
        ? "URL produksi webhook terhubung"
        : "Isi N8N_WEBHOOK_URL di .env.local",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600 mb-1">
            Ringkasan Operasional
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Dashboard TiketLoka
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/events"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-sm"
          >
            Kelola Event
          </Link>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 shadow-sm"
          >
            Monitor Pesanan
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* n8n Failed Alert */}
      {stats.n8n_failed_count > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-amber-950">
            <Workflow className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              Terdapat <strong>{stats.n8n_failed_count} pesanan</strong> dengan notifikasi n8n berstatus gagal. Anda dapat mengirim ulang dari halaman Pesanan & n8n.
            </span>
          </div>
          <Link
            href="/admin/orders"
            className="text-xs font-bold text-amber-900 underline whitespace-nowrap"
          >
            Tinjau Sekarang →
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue (PAID)"
          value={formatCurrencyExact(stats.total_revenue)}
          sublabel={`${stats.paid_orders} transaksi lunas`}
          icon={<Wallet className="w-5 h-5" />}
          tone="brand"
        />
        <StatCard
          label="Tiket Terjual"
          value={formatNumberID(stats.total_tickets_sold)}
          sublabel={`${stats.pending_orders} pesanan menunggu bayar`}
          icon={<Ticket className="w-5 h-5" />}
          tone="indigo"
        />
        <StatCard
          label="Event Aktif (Published)"
          value={formatNumberID(stats.active_events)}
          sublabel={`Dari ${stats.total_orders} total order masuk`}
          icon={<CalendarCheck2 className="w-5 h-5" />}
          tone="emerald"
        />
        <StatCard
          label="Rasio Konversi Bayar"
          value={`${stats.conversion_rate}%`}
          sublabel="Pesanan PAID ÷ total pesanan"
          icon={<TrendingUp className="w-5 h-5" />}
          tone="amber"
        />
      </div>

      {/* Chart + Top Events */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-8">
          <RevenueChart data={stats.daily_series} />
        </div>

        <div className="xl:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-base font-bold text-slate-900">
                Status Integrasi
              </h2>
            </CardHeader>
            <CardBody className="space-y-3 py-4">
              {integrations.map((item) => (
                <div
                  key={item.label}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">{item.label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{item.note}</p>
                  </div>
                  {item.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  )}
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-bold text-slate-900">
                Event Terlaris
              </h2>
            </CardHeader>
            <CardBody className="space-y-4 py-4">
              {stats.top_events.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada data penjualan.</p>
              ) : (
                stats.top_events.map((ev) => {
                  const pct =
                    ev.total_quota > 0
                      ? Math.min(100, Math.round((ev.tickets_sold / ev.total_quota) * 100))
                      : 0;
                  return (
                    <div key={ev.event_id} className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <p className="font-semibold text-slate-900 line-clamp-1">
                          {ev.title}
                        </p>
                        <span className="font-mono font-bold text-brand-600 tabular-nums shrink-0">
                          {formatCurrencyExact(ev.revenue)}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-indigoBrand-600 rounded-full"
                          style={{ width: `${Math.max(ev.tickets_sold > 0 ? 6 : 0, pct)}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {ev.tickets_sold} / {ev.total_quota} tiket · {ev.city}
                      </p>
                    </div>
                  );
                })
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Recent Orders */}
      <Card className="overflow-hidden">
        <CardHeader className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Pesanan Terbaru</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              6 transaksi terakhir yang masuk ke sistem
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline"
          >
            Lihat semua pesanan
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </CardHeader>

        {stats.recent_orders.length === 0 ? (
          <CardBody>
            <p className="text-sm text-slate-500">Belum ada transaksi masuk.</p>
          </CardBody>
        ) : (
          <TableContainer>
            <TableHead>
              <tr>
                <Th>Kode Order</Th>
                <Th>Pembeli</Th>
                <Th>Event</Th>
                <Th>Total</Th>
                <Th>Status</Th>
                <Th>n8n</Th>
              </tr>
            </TableHead>
            <tbody>
              {stats.recent_orders.map((order) => (
                <Tr key={order.id}>
                  <Td className="whitespace-nowrap">
                    <p className="font-mono text-xs font-bold text-slate-900">
                      {order.order_code}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateTimeID(order.created_at)}
                    </p>
                  </Td>
                  <Td>
                    <p className="font-semibold text-slate-900">{order.customer_name}</p>
                    <p className="text-xs text-slate-500">{order.customer_email}</p>
                  </Td>
                  <Td>
                    <p className="font-medium text-slate-800 max-w-[200px] truncate">
                      {order.event?.title ?? "-"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {order.quantity} tiket · {formatPaymentType(order.payment_type)}
                    </p>
                  </Td>
                  <Td className="font-bold tabular-nums whitespace-nowrap text-slate-900">
                    {formatCurrencyExact(order.total_amount)}
                  </Td>
                  <Td>
                    <PaymentStatusBadge status={order.payment_status} />
                  </Td>
                  <Td>
                    <N8nStatusBadge status={order.n8n_last_status} />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </TableContainer>
        )}
      </Card>
    </div>
  );
}
