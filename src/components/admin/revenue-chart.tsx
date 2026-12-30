"use client";

import React, { useState } from "react";
import { formatCurrencyExact, formatNumberID } from "@/lib/format";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

interface DailyPoint {
  date: string;
  label: string;
  revenue: number;
  orders: number;
}

export function RevenueChart({ data }: { data: DailyPoint[] }) {
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const values = data.map((d) => (metric === "revenue" ? d.revenue : d.orders));
  const maxValue = Math.max(1, ...values);
  const totalPeriod = values.reduce((acc, v) => acc + v, 0);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Tren {metric === "revenue" ? "Pendapatan" : "Transaksi"} (14 Hari Terakhir)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Total periode:{" "}
            <strong className="text-slate-900">
              {metric === "revenue"
                ? formatCurrencyExact(totalPeriod)
                : `${formatNumberID(totalPeriod)} pesanan`}
            </strong>
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start">
          <button
            type="button"
            onClick={() => setMetric("revenue")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              metric === "revenue"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Revenue
          </button>
          <button
            type="button"
            onClick={() => setMetric("orders")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              metric === "orders"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Jumlah Order
          </button>
        </div>
      </CardHeader>

      <CardBody className="flex-1 flex flex-col justify-end pt-6">
        <div className="relative h-56 flex items-end gap-1.5 sm:gap-2.5 border-b border-slate-200 pb-1">
          {/* Horizontal guide lines */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-1">
            {[0, 1, 2, 3].map((line) => (
              <div
                key={line}
                className="w-full border-t border-dashed border-slate-100"
              />
            ))}
          </div>

          {data.map((point, idx) => {
            const val = metric === "revenue" ? point.revenue : point.orders;
            const heightPct = val > 0 ? Math.max(8, (val / maxValue) * 100) : 2;
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={point.date}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="relative flex-1 h-full flex items-end justify-center group"
              >
                {isHovered && (
                  <div className="absolute -top-12 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap rounded-lg bg-slate-900 text-white px-2.5 py-1.5 text-[11px] shadow-lg pointer-events-none">
                    <p className="font-bold">{point.label}</p>
                    <p className="font-mono text-brand-300 tabular-nums">
                      {metric === "revenue"
                        ? formatCurrencyExact(point.revenue)
                        : `${point.orders} pesanan`}
                    </p>
                  </div>
                )}

                <div
                  className={`w-full max-w-[34px] rounded-t-lg transition-all duration-300 ${
                    val > 0
                      ? metric === "revenue"
                        ? isHovered
                          ? "bg-brand-600"
                          : "bg-brand-500"
                        : isHovered
                        ? "bg-indigoBrand-700"
                        : "bg-indigoBrand-600"
                      : "bg-slate-200/70"
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-1 pt-2.5 text-[10px] text-slate-400 font-medium">
          {data.map((point, idx) => (
            <span
              key={point.date}
              className={`flex-1 text-center truncate ${
                idx % 2 === 0 || idx === data.length - 1 ? "opacity-100" : "opacity-0 sm:opacity-60"
              }`}
            >
              {point.label.split(" ")[0]}
            </span>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
