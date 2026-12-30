"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UploadCloud, Image as ImageIcon, Loader2 } from "lucide-react";
import type { HeroBannerRow } from "@/types/database";
import { heroBannerSchema, type HeroBannerFormInput } from "@/lib/validation";
import { Modal } from "@/components/ui/modal";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ToastBanner } from "@/components/ui/toast-banner";

interface BannerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingBanner: HeroBannerRow | null;
  onSaved: (banner: HeroBannerRow) => void;
}

export function BannerFormModal({
  isOpen,
  onClose,
  editingBanner,
  onSaved,
}: BannerFormModalProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<HeroBannerFormInput>({
    resolver: zodResolver(heroBannerSchema),
    defaultValues: {
      title: "",
      subtitle: "",
      badge_text: "",
      image_url: "",
      cta_label: "Lihat Event",
      cta_url: "/events",
      sort_order: 1,
      is_active: true,
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setServerError(null);
    if (editingBanner) {
      reset({
        title: editingBanner.title,
        subtitle: editingBanner.subtitle,
        badge_text: editingBanner.badge_text ?? "",
        image_url: editingBanner.image_url,
        cta_label: editingBanner.cta_label,
        cta_url: editingBanner.cta_url,
        sort_order: editingBanner.sort_order,
        is_active: editingBanner.is_active,
      });
    } else {
      reset({
        title: "",
        subtitle: "",
        badge_text: "PROMO TERBARU",
        image_url: "",
        cta_label: "Jelajahi Event",
        cta_url: "/events",
        sort_order: 1,
        is_active: true,
      });
    }
  }, [isOpen, editingBanner, reset]);

  const previewUrl = watch("image_url");
  const previewTitle = watch("title");
  const previewBadge = watch("badge_text");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setServerError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "banners");

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const body = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !body.url) {
        setServerError(body.error || "Gagal mengunggah gambar banner.");
        return;
      }
      setValue("image_url", body.url, { shouldValidate: true });
    } catch {
      setServerError("Gagal terhubung ke server.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const onSubmit = async (values: HeroBannerFormInput) => {
    setServerError(null);
    try {
      const endpoint = editingBanner
        ? `/api/banners/${editingBanner.id}`
        : "/api/banners";
      const method = editingBanner ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = (await res.json()) as { data?: HeroBannerRow; error?: string };
      if (!res.ok || !body.data) {
        setServerError(body.error || "Gagal menyimpan banner.");
        return;
      }

      onSaved(body.data);
      onClose();
    } catch {
      setServerError("Gagal menghubungi server.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingBanner ? "Edit Hero Banner" : "Tambah Hero Banner"}
      description="Banner aktif akan tampil berurutan pada Hero Slider di beranda TiketLoka."
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {serverError && (
          <ToastBanner
            tone="error"
            message={serverError}
            onDismiss={() => setServerError(null)}
          />
        )}

        {/* Live Preview */}
        <div className="relative h-40 rounded-2xl overflow-hidden bg-slate-900">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Preview hero banner"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-600">
              <ImageIcon className="w-8 h-8" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/45 to-transparent p-5 flex flex-col justify-end">
            {previewBadge && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                {previewBadge}
              </span>
            )}
            <p className="text-lg font-extrabold text-white line-clamp-2 max-w-md">
              {previewTitle || "Judul Hero Banner"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer hover:bg-slate-800">
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <UploadCloud className="w-3.5 h-3.5" />
            )}
            {uploading ? "Mengunggah..." : "Upload Banner ke Storage"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
          <span className="text-[11px] text-slate-500">Rekomendasi rasio 16:7 / landscape</span>
        </div>

        <Input
          label="URL Gambar Banner"
          placeholder="https://..."
          required
          error={errors.image_url?.message}
          {...register("image_url")}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <Input
              label="Judul Banner"
              placeholder="Temukan Konser Terbaik Minggu Ini"
              required
              error={errors.title?.message}
              {...register("title")}
            />
          </div>
          <Input
            label="Label Badge"
            placeholder="EARLY BIRD"
            error={errors.badge_text?.message}
            {...register("badge_text")}
          />
        </div>

        <Textarea
          label="Subjudul / Pengumuman"
          required
          className="min-h-[76px]"
          error={errors.subtitle?.message}
          {...register("subtitle")}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Label Tombol CTA"
            required
            error={errors.cta_label?.message}
            {...register("cta_label")}
          />
          <Input
            label="Tujuan URL CTA"
            placeholder="/events"
            required
            error={errors.cta_url?.message}
            {...register("cta_url")}
          />
          <Input
            type="number"
            label="Urutan Tampil"
            min={0}
            required
            error={errors.sort_order?.message}
            {...register("sort_order")}
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-slate-300 text-brand-500 focus:ring-brand-500"
            {...register("is_active")}
          />
          Aktifkan banner ini di homepage
        </label>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {editingBanner ? "Simpan Perubahan" : "Tambah Banner"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
