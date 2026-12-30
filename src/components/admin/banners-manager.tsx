"use client";

import React, { useState } from "react";
import { Plus, Pencil, Trash2, Eye, EyeOff, Image as ImageIcon } from "lucide-react";
import type { HeroBannerRow } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ToastBanner } from "@/components/ui/toast-banner";
import { EmptyState } from "@/components/ui/empty-state";
import { BannerFormModal } from "@/components/admin/banner-form-modal";

export function BannersManager({
  initialBanners,
}: {
  initialBanners: HeroBannerRow[];
}) {
  const [banners, setBanners] = useState<HeroBannerRow[]>(initialBanners);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HeroBannerRow | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  const handleSaved = (saved: HeroBannerRow) => {
    setBanners((prev) => {
      const exists = prev.some((b) => b.id === saved.id);
      const next = exists
        ? prev.map((b) => (b.id === saved.id ? saved : b))
        : [...prev, saved];
      return next.sort((a, b) => a.sort_order - b.sort_order);
    });
    setFeedback({
      tone: "success",
      message: editing ? "Hero banner diperbarui." : "Hero banner baru ditambahkan.",
    });
    setEditing(null);
  };

  const handleToggleActive = async (banner: HeroBannerRow) => {
    setBusyId(banner.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/banners/${banner.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: banner.title,
          subtitle: banner.subtitle,
          badge_text: banner.badge_text ?? "",
          image_url: banner.image_url,
          cta_label: banner.cta_label,
          cta_url: banner.cta_url,
          sort_order: banner.sort_order,
          is_active: !banner.is_active,
        }),
      });
      const body = (await res.json()) as { data?: HeroBannerRow; error?: string };
      if (!res.ok || !body.data) {
        setFeedback({ tone: "error", message: body.error || "Gagal mengubah status." });
        return;
      }
      setBanners((prev) =>
        prev.map((b) => (b.id === banner.id ? body.data! : b))
      );
      setFeedback({
        tone: "success",
        message: `Banner "${banner.title}" sekarang ${
          body.data.is_active ? "Aktif" : "Nonaktif"
        }.`,
      });
    } catch {
      setFeedback({ tone: "error", message: "Gagal terhubung ke server." });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (banner: HeroBannerRow) => {
    if (!window.confirm(`Hapus banner "${banner.title}"?`)) return;
    setBusyId(banner.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/banners/${banner.id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        setFeedback({ tone: "error", message: body.error || "Gagal menghapus banner." });
        return;
      }
      setBanners((prev) => prev.filter((b) => b.id !== banner.id));
      setFeedback({ tone: "success", message: "Hero banner berhasil dihapus." });
    } catch {
      setFeedback({ tone: "error", message: "Gagal terhubung ke server." });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            CMS Hero Banner
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Atur slider promosi & pengumuman utama yang tampil di beranda TiketLoka.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Tambah Banner
        </Button>
      </div>

      {feedback && (
        <ToastBanner
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {banners.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="w-6 h-6" />}
          title="Belum ada hero banner"
          description="Tambahkan banner pertama untuk mengisi slider utama pada halaman depan."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Buat Banner Pertama
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {banners.map((banner) => (
            <div
              key={banner.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-card flex flex-col"
            >
              <div className="relative h-48 bg-slate-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={banner.image_url}
                  alt={banner.title}
                  className={`w-full h-full object-cover ${
                    banner.is_active ? "opacity-100" : "opacity-45 grayscale"
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-slate-950/60 backdrop-blur-md text-[11px] font-mono font-bold text-white border border-white/15">
                      Urutan #{banner.sort_order}
                    </span>
                    <Badge tone={banner.is_active ? "success" : "neutral"}>
                      {banner.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </div>
                  <div>
                    {banner.badge_text && (
                      <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300 mb-1">
                        {banner.badge_text}
                      </p>
                    )}
                    <h3 className="text-lg font-extrabold text-white line-clamp-2 leading-tight">
                      {banner.title}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-sm text-slate-600 line-clamp-2">{banner.subtitle}</p>
                  <p className="text-xs font-mono text-slate-400">
                    CTA: <strong className="text-slate-700">{banner.cta_label}</strong> →{" "}
                    {banner.cta_url}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={busyId === banner.id}
                    onClick={() => void handleToggleActive(banner)}
                    leftIcon={
                      banner.is_active ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {banner.is_active ? "Nonaktifkan" : "Aktifkan"}
                  </Button>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditing(banner);
                        setModalOpen(true);
                      }}
                      leftIcon={<Pencil className="w-3.5 h-3.5" />}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busyId === banner.id}
                      onClick={() => void handleDelete(banner)}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                    >
                      Hapus
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <BannerFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingBanner={editing}
        onSaved={handleSaved}
      />
    </div>
  );
}
