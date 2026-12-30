import { z } from "zod";
import { EVENT_CATEGORIES } from "@/types/database";

const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith("/")) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "URL harus diawali https://, http://, atau path lokal /" }
  );

export const eventSchema = z.object({
  title: z.string().trim().min(4, "Judul minimal 4 karakter").max(160),
  slug: z
    .string()
    .trim()
    .min(3, "Slug minimal 3 karakter")
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung"),
  category: z.enum(EVENT_CATEGORIES as [string, ...string[]]),
  short_description: z
    .string()
    .trim()
    .min(10, "Ringkasan minimal 10 karakter")
    .max(280, "Ringkasan maksimal 280 karakter"),
  description: z.string().trim().min(20, "Deskripsi lengkap minimal 20 karakter").max(10000),
  banner_url: safeUrlSchema.optional().nullable().or(z.literal("")),
  venue: z.string().trim().min(3, "Nama venue minimal 3 karakter").max(160),
  city: z.string().trim().min(2, "Nama kota minimal 2 karakter").max(80),
  event_date: z.string().min(1, "Tanggal mulai wajib diisi"),
  end_date: z.string().optional().nullable().or(z.literal("")),
  organizer_name: z.string().trim().min(2, "Nama penyelenggara wajib diisi").max(120),
  price: z.coerce.number().int().min(0, "Harga tidak boleh negatif").max(50_000_000),
  total_quota: z.coerce.number().int().min(1, "Kuota minimal 1").max(100_000),
  available_quota: z.coerce.number().int().min(0, "Sisa kuota tidak boleh negatif").optional(),
  is_featured: z.boolean().default(false),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
});

export type EventFormInput = z.infer<typeof eventSchema>;

export const heroBannerSchema = z.object({
  title: z.string().trim().min(4, "Judul banner minimal 4 karakter").max(140),
  subtitle: z.string().trim().min(8, "Subjudul minimal 8 karakter").max(280),
  badge_text: z.string().trim().max(40).optional().nullable().or(z.literal("")),
  image_url: safeUrlSchema.refine((val) => val.length > 0, "Gambar banner wajib diisi"),
  cta_label: z.string().trim().min(2, "Label tombol minimal 2 karakter").max(40),
  cta_url: safeUrlSchema.refine((val) => val.length > 0, "URL tombol wajib diisi"),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_active: z.boolean().default(true),
});

export type HeroBannerFormInput = z.infer<typeof heroBannerSchema>;

export const checkoutSchema = z.object({
  event_id: z.string().uuid("ID event tidak valid"),
  customer_name: z.string().trim().min(3, "Nama lengkap minimal 3 karakter").max(120),
  customer_email: z.string().trim().toLowerCase().email("Format email tidak valid").max(160),
  customer_phone: z
    .string()
    .trim()
    .regex(/^(\+62|62|0)[0-9]{8,14}$/, "Nomor WhatsApp/HP Indonesia tidak valid (contoh: 081234567890)"),
  quantity: z.coerce
    .number()
    .int()
    .min(1, "Minimal 1 tiket")
    .max(10, "Maksimal 10 tiket per transaksi"),
});

export type CheckoutFormInput = z.infer<typeof checkoutSchema>;

export const orderLookupSchema = z.object({
  order_code: z
    .string()
    .trim()
    .toUpperCase()
    .min(6, "Masukkan kode pesanan yang valid")
    .max(40),
  customer_email: z.string().trim().toLowerCase().email("Format email tidak valid"),
});

export type OrderLookupFormInput = z.infer<typeof orderLookupSchema>;

export const midtransWebhookSchema = z.object({
  transaction_time: z.string().optional(),
  transaction_status: z.string().min(1),
  transaction_id: z.string().optional(),
  status_message: z.string().optional(),
  status_code: z.string().min(1),
  signature_key: z.string().min(1),
  payment_type: z.string().optional(),
  order_id: z.string().min(1),
  merchant_id: z.string().optional(),
  gross_amount: z.string().min(1),
  fraud_status: z.string().optional(),
  currency: z.string().optional(),
  settlement_time: z.string().optional(),
});

export type MidtransWebhookPayload = z.infer<typeof midtransWebhookSchema>;

export const n8nTriggerSchema = z.object({
  order_id: z.string().uuid("ID pesanan tidak valid"),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
