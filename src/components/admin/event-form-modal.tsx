"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UploadCloud, Image as ImageIcon, Loader2 } from "lucide-react";
import { EVENT_CATEGORIES, type EventRow } from "@/types/database";
import { eventSchema, type EventFormInput } from "@/lib/validation";
import { slugify, toDateTimeLocalValue } from "@/lib/format";
import { Modal } from "@/components/ui/modal";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ToastBanner } from "@/components/ui/toast-banner";

interface EventFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingEvent: EventRow | null;
  onSaved: (event: EventRow) => void;
}

export function EventFormModal({
  isOpen,
  onClose,
  editingEvent,
  onSaved,
}: EventFormModalProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EventFormInput>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: "",
      slug: "",
      category: "Konser & Musik",
      short_description: "",
      description: "",
      banner_url: "",
      venue: "",
      city: "",
      event_date: "",
      end_date: "",
      organizer_name: "TiketLoka Partner",
      price: 150000,
      total_quota: 100,
      available_quota: 100,
      is_featured: false,
      status: "published",
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setServerError(null);
    if (editingEvent) {
      reset({
        title: editingEvent.title,
        slug: editingEvent.slug,
        category: editingEvent.category,
        short_description: editingEvent.short_description,
        description: editingEvent.description,
        banner_url: editingEvent.banner_url ?? "",
        venue: editingEvent.venue,
        city: editingEvent.city,
        event_date: toDateTimeLocalValue(editingEvent.event_date),
        end_date: toDateTimeLocalValue(editingEvent.end_date),
        organizer_name: editingEvent.organizer_name,
        price: editingEvent.price,
        total_quota: editingEvent.total_quota,
        available_quota: editingEvent.available_quota,
        is_featured: editingEvent.is_featured,
        status: editingEvent.status,
      });
    } else {
      const nextWeek = new Date(Date.now() + 7 * 86_400_000);
      nextWeek.setMinutes(0, 0, 0);
      reset({
        title: "",
        slug: "",
        category: "Konser & Musik",
        short_description: "",
        description: "",
        banner_url: "",
        venue: "",
        city: "Jakarta",
        event_date: toDateTimeLocalValue(nextWeek.toISOString()),
        end_date: "",
        organizer_name: "TiketLoka Partner",
        price: 150000,
        total_quota: 100,
        available_quota: 100,
        is_featured: false,
        status: "published",
      });
    }
  }, [isOpen, editingEvent, reset]);

  const bannerUrl = watch("banner_url");
  const titleVal = watch("title");

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setServerError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "events");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const body = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !body.url) {
        setServerError(body.error || "Gagal mengunggah poster ke Supabase Storage.");
        return;
      }
      setValue("banner_url", body.url, { shouldValidate: true });
    } catch {
      setServerError("Gagal terhubung ke server saat mengunggah gambar.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const onSubmit = async (values: EventFormInput) => {
    setServerError(null);
    try {
      const endpoint = editingEvent ? `/api/events/${editingEvent.id}` : "/api/events";
      const method = editingEvent ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const body = (await res.json()) as { data?: EventRow; error?: string };
      if (!res.ok || !body.data) {
        setServerError(body.error || "Gagal menyimpan data event.");
        return;
      }

      onSaved(body.data);
      onClose();
    } catch {
      setServerError("Koneksi gagal saat menyimpan event.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingEvent ? "Edit Event" : "Tambah Event Baru"}
      description="Poster dapat diunggah langsung ke bucket Supabase Storage (tiketloka-media)."
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {serverError && (
          <ToastBanner
            tone="error"
            message={serverError}
            onDismiss={() => setServerError(null)}
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Judul Event"
            placeholder="Contoh: Jakarta Jazz Night 2027"
            required
            error={errors.title?.message}
            {...register("title")}
          />
          <div className="space-y-1.5">
            <Input
              label="Slug URL"
              placeholder="jakarta-jazz-night-2027"
              required
              className="font-mono text-xs"
              error={errors.slug?.message}
              {...register("slug")}
            />
            {!editingEvent && (
              <button
                type="button"
                onClick={() => setValue("slug", slugify(titleVal || ""), { shouldValidate: true })}
                className="text-[11px] font-semibold text-indigoBrand-600 hover:underline"
              >
                Buat slug otomatis dari judul
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Select label="Kategori" required error={errors.category?.message} {...register("category")}>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>

          <Select label="Status Publikasi" required error={errors.status?.message} {...register("status")}>
            <option value="published">Published (Tampil Publik)</option>
            <option value="draft">Draft (Internal)</option>
            <option value="archived">Archived (Disembunyikan)</option>
          </Select>

          <Input
            label="Penyelenggara"
            required
            error={errors.organizer_name?.message}
            {...register("organizer_name")}
          />
        </div>

        {/* Image Upload & Preview */}
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-full sm:w-44 aspect-[16/10] rounded-xl bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
              {bannerUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={bannerUrl}
                  alt="Preview poster"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImageIcon className="w-6 h-6 text-slate-400" />
              )}
            </div>
            <div className="flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer hover:bg-slate-800 transition-colors">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5" />
                  )}
                  {uploading ? "Mengunggah..." : "Upload ke Supabase Storage"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleUploadBanner}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
                <span className="text-[11px] text-slate-500">JPG, PNG, WebP · maks 5 MB</span>
              </div>
              <Input
                placeholder="Atau tempel URL gambar https://..."
                error={errors.banner_url?.message}
                {...register("banner_url")}
              />
            </div>
          </div>
        </div>

        <Textarea
          label="Ringkasan Singkat (Card Katalog)"
          placeholder="Maksimal 280 karakter..."
          required
          className="min-h-[72px]"
          error={errors.short_description?.message}
          {...register("short_description")}
        />

        <Textarea
          label="Deskripsi Lengkap Event"
          placeholder="Tuliskan rundown, fasilitas tiket, syarat masuk..."
          required
          className="min-h-[120px]"
          error={errors.description?.message}
          {...register("description")}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Nama Venue"
            placeholder="Contoh: Balai Kartini Expo Hall"
            required
            error={errors.venue?.message}
            {...register("venue")}
          />
          <Input
            label="Kota"
            placeholder="Contoh: Jakarta"
            required
            error={errors.city?.message}
            {...register("city")}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            type="datetime-local"
            label="Tanggal & Jam Mulai"
            required
            error={errors.event_date?.message}
            {...register("event_date")}
          />
          <Input
            type="datetime-local"
            label="Tanggal & Jam Selesai (Opsional)"
            error={errors.end_date?.message}
            {...register("end_date")}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            type="number"
            label="Harga Tiket (Rp)"
            min={0}
            required
            hint="Isi 0 untuk event gratis"
            error={errors.price?.message}
            {...register("price")}
          />
          <Input
            type="number"
            label="Total Kuota"
            min={1}
            required
            error={errors.total_quota?.message}
            {...register("total_quota")}
          />
          <Input
            type="number"
            label="Sisa Kuota Tersedia"
            min={0}
            error={errors.available_quota?.message}
            {...register("available_quota")}
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-slate-300 text-brand-500 focus:ring-brand-500"
            {...register("is_featured")}
          />
          Tampilkan sebagai <strong>Event Unggulan</strong> di beranda
        </label>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {editingEvent ? "Simpan Perubahan" : "Publikasikan Event"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
