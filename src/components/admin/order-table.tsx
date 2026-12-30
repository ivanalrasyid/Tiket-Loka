"use client";

import React, { useState } from "react";
import { Send, Eye, AlertTriangle } from "lucide-react";
import type { OrderWithEvent } from "@/types/database";
import {
  formatCurrencyExact,
  formatDateTimeID,
  formatPaymentType,
} from "@/lib/format";
import { N8nStatusBadge, PaymentStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableContainer, TableHead, Td, Th, Tr } from "@/components/ui/table";
import { Modal } from "@/components/ui/modal";

interface OrderTableProps {
  orders: OrderWithEvent[];
  onTriggerN8n: (order: OrderWithEvent) => Promise<void>;
  triggeringId: string | null;
  compact?: boolean;
}

export function OrderTable({
  orders,
  onTriggerN8n,
  triggeringId,
  compact = false,
}: OrderTableProps) {
  const [selectedOrder, setSelectedOrder] = useState<OrderWithEvent | null>(null);

  return (
    <>
      <TableContainer>
        <TableHead>
          <tr>
            <Th>Kode Pesanan</Th>
            <Th>Pembeli</Th>
            <Th>Event</Th>
            <Th>Total</Th>
            <Th>Status</Th>
            {!compact && <Th>n8n</Th>}
            <Th className="text-right">Aksi</Th>
          </tr>
        </TableHead>
        <tbody>
          {orders.map((order) => (
            <Tr key={order.id}>
              <Td className="whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-slate-900">
                    {order.order_code}
                  </span>
                  {order.stock_conflict && (
                    <span title="Konflik kuota saat webhook masuk — mohon periksa refund">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {formatDateTimeID(order.created_at)}
                </p>
              </Td>

              <Td>
                <p className="font-semibold text-slate-900 whitespace-nowrap">
                  {order.customer_name}
                </p>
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

              {!compact && (
                <Td>
                  <div className="space-y-1">
                    <N8nStatusBadge status={order.n8n_last_status} />
                    {order.n8n_attempts > 0 && (
                      <p className="text-[10px] text-slate-400">
                        {order.n8n_attempts}× percobaan
                      </p>
                    )}
                  </div>
                </Td>
              )}

              <Td className="text-right whitespace-nowrap">
                <div className="inline-flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedOrder(order)}
                    leftIcon={<Eye className="w-3.5 h-3.5" />}
                  >
                    Detail
                  </Button>
                  {!compact && (
                    <Button
                      variant="indigo"
                      size="sm"
                      isLoading={triggeringId === order.id}
                      onClick={() => void onTriggerN8n(order)}
                      leftIcon={<Send className="w-3.5 h-3.5" />}
                    >
                      Resend n8n
                    </Button>
                  )}
                </div>
              </Td>
            </Tr>
          ))}
        </tbody>
      </TableContainer>

      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Detail Pesanan ${selectedOrder?.order_code ?? ""}`}
        description="Informasi lengkap transaksi Midtrans, kode E-Ticket, dan log pengiriman n8n."
        maxWidth="2xl"
      >
        {selectedOrder && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <PaymentStatusBadge status={selectedOrder.payment_status} />
              <N8nStatusBadge status={selectedOrder.n8n_last_status} />
              {selectedOrder.stock_conflict && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Stock Conflict
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-slate-50 border border-slate-200 p-4">
              <div>
                <p className="text-xs text-slate-400">Pembeli</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {selectedOrder.customer_name}
                </p>
                <p className="text-xs text-slate-600">{selectedOrder.customer_email}</p>
                <p className="text-xs text-slate-600">{selectedOrder.customer_phone}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Event & Total</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {selectedOrder.event?.title ?? "-"}
                </p>
                <p className="text-xs text-slate-600">
                  {selectedOrder.quantity}× {formatCurrencyExact(selectedOrder.unit_price)}
                </p>
                <p className="font-extrabold text-brand-600 tabular-nums mt-0.5">
                  {formatCurrencyExact(selectedOrder.total_amount)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <p className="font-bold text-slate-700">Metadata Midtrans</p>
                <p className="text-slate-600">
                  Metode: <strong>{formatPaymentType(selectedOrder.payment_type)}</strong>
                </p>
                <p className="text-slate-600 font-mono break-all">
                  TX ID: {selectedOrder.midtrans_transaction_id ?? "-"}
                </p>
                <p className="text-slate-600">
                  Dibayar: {selectedOrder.paid_at ? formatDateTimeID(selectedOrder.paid_at) : "-"}
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="font-bold text-slate-700">Status Webhook n8n</p>
                <p className="text-slate-600">
                  Percobaan: <strong>{selectedOrder.n8n_attempts}×</strong>
                </p>
                <p className="text-slate-600">
                  Terkirim terakhir:{" "}
                  {selectedOrder.n8n_notified_at
                    ? formatDateTimeID(selectedOrder.n8n_notified_at)
                    : "-"}
                </p>
                {selectedOrder.n8n_last_error && (
                  <p className="text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">
                    {selectedOrder.n8n_last_error}
                  </p>
                )}
              </div>
            </div>

            {selectedOrder.ticket_codes.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700">
                  Kode E-Ticket ({selectedOrder.ticket_codes.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedOrder.ticket_codes.map((code) => (
                    <span
                      key={code}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-mono text-xs font-semibold"
                    >
                      {code}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedOrder.notes && (
              <div className="text-xs text-slate-700 bg-amber-50 border border-amber-200 rounded-xl p-3 whitespace-pre-line">
                {selectedOrder.notes}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button variant="outline" onClick={() => setSelectedOrder(null)}>
                Tutup
              </Button>
              <Button
                variant="indigo"
                isLoading={triggeringId === selectedOrder.id}
                onClick={() => void onTriggerN8n(selectedOrder)}
                leftIcon={<Send className="w-3.5 h-3.5" />}
              >
                Resend n8n Notification
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
