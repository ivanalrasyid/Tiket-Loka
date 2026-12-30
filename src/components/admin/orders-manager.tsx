"use client";

import React, { useMemo, useState } from "react";
import { RefreshCw, Search, ShoppingBag } from "lucide-react";
import type { OrderWithEvent, PaymentStatus } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ToastBanner } from "@/components/ui/toast-banner";
import { EmptyState } from "@/components/ui/empty-state";
import { OrderTable } from "@/components/admin/order-table";

const STATUS_TABS: Array<{ id: "ALL" | PaymentStatus; label: string }> = [
  { id: "ALL", label: "Semua" },
  { id: "PAID", label: "Lunas" },
  { id: "PENDING", label: "Pending" },
  { id: "EXPIRED", label: "Expired" },
  { id: "FAILED", label: "Gagal" },
  { id: "REFUNDED", label: "Refund" },
];

export function OrdersManager({
  initialOrders,
}: {
  initialOrders: OrderWithEvent[];
}) {
  const [orders, setOrders] = useState<OrderWithEvent[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<"ALL" | PaymentStatus>("ALL");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [triggeringId, setTriggeringId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error" | "warning";
    message: string;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "ALL" && order.payment_status !== statusFilter) return false;
      if (q) {
        const hay = `${order.order_code} ${order.customer_name} ${order.customer_email} ${order.event?.title ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  const reloadOrders = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      const body = (await res.json()) as { data?: OrderWithEvent[]; error?: string };
      if (res.ok && body.data) {
        setOrders(body.data);
      } else {
        setFeedback({
          tone: "error",
          message: body.error || "Gagal memuat ulang daftar pesanan.",
        });
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleTriggerN8n = async (order: OrderWithEvent) => {
    setTriggeringId(order.id);
    setFeedback(null);
    try {
      const res = await fetch("/api/n8n/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: order.id }),
      });

      const body = (await res.json()) as {
        success?: boolean;
        status?: "sent" | "failed" | "skipped";
        message?: string;
        error?: string;
      };

      await reloadOrders();

      if (body.status === "sent") {
        setFeedback({
          tone: "success",
          message: `Notifikasi n8n untuk ${order.order_code} berhasil dikirim!`,
        });
      } else if (body.status === "skipped") {
        setFeedback({
          tone: "warning",
          message:
            body.message ||
            "N8N_WEBHOOK_URL belum dikonfigurasi pada .env.local.",
        });
      } else {
        setFeedback({
          tone: "error",
          message:
            body.message || body.error || "Gagal mengirim notifikasi ke webhook n8n.",
        });
      }
    } catch {
      setFeedback({
        tone: "error",
        message: "Koneksi gagal saat memicu webhook n8n.",
      });
    } finally {
      setTriggeringId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Monitoring Pesanan & n8n
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pantau status callback Midtrans Sandbox dan kirim ulang notifikasi Email/Sheets/Telegram melalui n8n.
          </p>
        </div>
        <Button
          variant="outline"
          isLoading={refreshing}
          onClick={() => void reloadOrders()}
          leftIcon={<RefreshCw className="w-4 h-4" />}
        >
          Segarkan Data
        </Button>
      </div>

      {feedback && (
        <ToastBanner
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <Card className="overflow-hidden">
        <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode pesanan, nama, email, atau event..."
              className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6 pt-0">
            <EmptyState
              icon={<ShoppingBag className="w-6 h-6" />}
              title="Belum ada pesanan ditemukan"
              description="Pesanan baru yang dibuat melalui checkout publik akan tampil otomatis di sini."
            />
          </div>
        ) : (
          <OrderTable
            orders={filtered}
            onTriggerN8n={handleTriggerN8n}
            triggeringId={triggeringId}
          />
        )}
      </Card>
    </div>
  );
}
