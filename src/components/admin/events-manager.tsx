"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ExternalLink,
  CalendarDays,
  Star,
} from "lucide-react";
import type { EventRow } from "@/types/database";
import { formatNumberID, formatRupiah, formatShortDateID } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EventStatusBadge } from "@/components/ui/badge";
import { TableContainer, TableHead, Td, Th, Tr } from "@/components/ui/table";
import { ToastBanner } from "@/components/ui/toast-banner";
import { EmptyState } from "@/components/ui/empty-state";
import { EventFormModal } from "@/components/admin/event-form-modal";

export function EventsManager({ initialEvents }: { initialEvents: EventRow[] }) {
  const [events, setEvents] = useState<EventRow[]>(initialEvents);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EventRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (statusFilter !== "all" && ev.status !== statusFilter) return false;
      if (q) {
        const hay = `${ev.title} ${ev.city} ${ev.venue} ${ev.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, search, statusFilter]);

  const handleSaved = (saved: EventRow) => {
    setEvents((prev) => {
      const exists = prev.some((e) => e.id === saved.id);
      if (exists) return prev.map((e) => (e.id === saved.id ? saved : e));
      return [saved, ...prev];
    });
    setFeedback({
      tone: "success",
      message: editing
        ? `Event "${saved.title}" berhasil diperbarui.`
        : `Event "${saved.title}" berhasil ditambahkan.`,
    });
    setEditing(null);
  };

  const handleDelete = async (ev: EventRow) => {
    const confirmed = window.confirm(
      `Hapus event "${ev.title}"? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;

    setDeletingId(ev.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/events/${ev.id}`, { method: "DELETE" });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          tone: "error",
          message: body.error || "Gagal menghapus event.",
        });
        return;
      }
      setEvents((prev) => prev.filter((item) => item.id !== ev.id));
      setFeedback({
        tone: "success",
        message: `Event "${ev.title}" telah dihapus.`,
      });
    } catch {
      setFeedback({ tone: "error", message: "Gagal menghubungi server." });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Manajemen Event
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tambah, ubah, publikasikan event, dan unggah poster langsung ke Supabase Storage.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Tambah Event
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
        <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul event, kota, atau kategori..."
              className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {[
              { id: "all", label: "Semua" },
              { id: "published", label: "Published" },
              { id: "draft", label: "Draft" },
              { id: "archived", label: "Archived" },
            ].map((tab) => (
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
              icon={<CalendarDays className="w-6 h-6" />}
              title="Belum ada event sesuai filter"
              description="Tambahkan event baru atau ubah kata kunci pencarian di atas."
            />
          </div>
        ) : (
          <TableContainer>
            <TableHead>
              <tr>
                <Th>Event</Th>
                <Th>Jadwal & Kota</Th>
                <Th>Harga</Th>
                <Th>Kuota</Th>
                <Th>Status</Th>
                <Th className="text-right">Aksi</Th>
              </tr>
            </TableHead>
            <tbody>
              {filtered.map((ev) => {
                const sold = Math.max(0, ev.total_quota - ev.available_quota);
                const pct =
                  ev.total_quota > 0 ? Math.round((sold / ev.total_quota) * 100) : 0;
                return (
                  <Tr key={ev.id}>
                    <Td>
                      <div className="flex items-center gap-3 min-w-[240px]">
                        <div className="w-14 h-10 rounded-lg bg-slate-200 overflow-hidden shrink-0">
                          {ev.banner_url && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={ev.banner_url}
                              alt={ev.title}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-slate-900 truncate max-w-[240px]">
                              {ev.title}
                            </p>
                            {ev.is_featured && (
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-slate-500">{ev.category}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap">
                      <p className="font-medium text-slate-800">
                        {formatShortDateID(ev.event_date)}
                      </p>
                      <p className="text-xs text-slate-500">{ev.city}</p>
                    </Td>
                    <Td className="font-bold tabular-nums whitespace-nowrap text-slate-900">
                      {formatRupiah(ev.price)}
                    </Td>
                    <Td>
                      <div className="w-28 space-y-1">
                        <p className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                          {formatNumberID(ev.available_quota)} / {formatNumberID(ev.total_quota)}
                        </p>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-brand-500 rounded-full"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <EventStatusBadge status={ev.status} />
                    </Td>
                    <Td className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {ev.status === "published" && (
                          <Link
                            href={`/events/${ev.slug}`}
                            target="_blank"
                            title="Lihat halaman publik"
                            className="p-2 rounded-lg text-slate-500 hover:text-indigoBrand-600 hover:bg-indigoBrand-50 transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(ev);
                            setModalOpen(true);
                          }}
                          title="Edit event"
                          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === ev.id}
                          onClick={() => void handleDelete(ev)}
                          title="Hapus event"
                          className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </TableContainer>
        )}
      </Card>

      <EventFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingEvent={editing}
        onSaved={handleSaved}
      />
    </div>
  );
}
