"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Calendar, MapPin, User, Ticket } from "lucide-react";
import { formatDateTimeID } from "@/lib/format";

interface TicketPassCardProps {
  ticketCode: string;
  orderCode: string;
  customerName: string;
  eventTitle: string;
  venue: string;
  city: string;
  eventDate: string;
  category: string;
  index: number;
  total: number;
}

export function TicketPassCard({
  ticketCode,
  orderCode,
  customerName,
  eventTitle,
  venue,
  city,
  eventDate,
  category,
  index,
  total,
}: TicketPassCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(
      JSON.stringify({
        platform: "TiketLoka",
        ticket: ticketCode,
        order: orderCode,
      }),
      {
        width: 240,
        margin: 1,
        color: {
          dark: "#0f172a",
          light: "#ffffff",
        },
      }
    )
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [ticketCode, orderCode]);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-card print:shadow-none print:break-inside-avoid">
      <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
            <Ticket className="w-4 h-4 -rotate-12" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-brand-300">
              E-Ticket Resmi · {category}
            </p>
            <p className="font-mono text-xs text-slate-300">
              Tiket {index} dari {total}
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold">
          VALID
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12">
        <div className="sm:col-span-8 p-6 space-y-4">
          <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
            {eventTitle}
          </h3>
          <div className="grid grid-cols-1 gap-2.5 text-sm text-slate-600">
            <p className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-brand-500 shrink-0" />
              <span className="font-medium text-slate-800">
                {formatDateTimeID(eventDate)}
              </span>
            </p>
            <p className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-indigoBrand-600 shrink-0" />
              <span>
                {venue}, {city}
              </span>
            </p>
            <p className="flex items-center gap-2.5">
              <User className="w-4 h-4 text-slate-500 shrink-0" />
              <span>{customerName}</span>
            </p>
          </div>
          <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-6 text-xs">
            <div>
              <p className="text-slate-400">Kode Pesanan</p>
              <p className="font-mono font-bold text-slate-900 mt-0.5">{orderCode}</p>
            </div>
            <div>
              <p className="text-slate-400">Kode Tiket</p>
              <p className="font-mono font-bold text-brand-600 mt-0.5">{ticketCode}</p>
            </div>
          </div>
        </div>

        <div className="sm:col-span-4 border-t sm:border-t-0 sm:border-l border-dashed border-slate-200 p-6 flex flex-col items-center justify-center bg-slate-50/70">
          <div className="w-36 h-36 bg-white rounded-2xl border border-slate-200 p-2 flex items-center justify-center shadow-sm">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`QR Code untuk tiket ${ticketCode}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="w-full h-full rounded-lg bg-slate-100 animate-pulse" />
            )}
          </div>
          <p className="mt-3 text-[11px] text-center text-slate-500 font-medium">
            Tunjukkan QR ini saat check-in di lokasi event
          </p>
        </div>
      </div>
    </div>
  );
}
