<div align="center">

# TiketLoka

**Platform Event & Tiket Digital *End-to-End* + CMS Admin Panel**

Dibangun dengan **Next.js 15 (App Router)**, **Supabase (PostgreSQL, Auth, Storage)**, **Midtrans Sandbox**, dan automasi **n8n**.

![Next.js 15](https://img.shields.io/badge/Next.js-15-0F172A?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth%20%2B%20Storage-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![Midtrans](https://img.shields.io/badge/Midtrans-Sandbox%20Snap-FF5A36?style=flat-square)
![n8n](https://img.shields.io/badge/n8n-Automation-EA4B71?style=flat-square&logo=n8n&logoColor=white)

[Demo Alur](#-tampilan-aplikasi) · [Arsitektur](#-arsitektur-sistem) · [Mulai Cepat](#-mulai-cepat-4-langkah) · [API](#-referensi-api)

</div>

---

## Ringkasan Singkat

**TiketLoka** menangani alur *e-ticketing* secara utuh dari sisi pengunjung hingga admin:

- **Pengunjung:** Jelajahi event → lihat kuota *real-time* → checkout (Midtrans Snap atau tiket gratis) → lacak pesanan & cetak **E-Ticket QR**.
- **Admin CMS:** Kelola event & upload poster (Supabase Storage), atur Hero Banner beranda, pantau grafik revenue, dan picu ulang notifikasi **n8n**.
- **Automasi:** Saat pesanan berubah **`PAID`**, **n8n** otomatis mengirim **email Invoice & E-Ticket HTML**, mencatat ke **Google Sheets**, dan mengirim alert **Telegram**.

> **Keamanan GitHub:** Seluruh kredensial asli (Supabase, Midtrans, n8n, dan Gmail SMTP) **tidak di-push ke repository**. File `.env.local` masuk `.gitignore`; panduan pengambilan setiap key terdokumentasi di [`.env.example`](./.env.example).

---

## Tampilan Aplikasi

### 1. Transisi Loading Berlogo TiketLoka
Setiap perpindahan halaman menampilkan animasi cincin gradien & emblem **TiketLoka**, disertai *shimmer loading skeleton* sesuai tata letak tiap route.

![Loading Logo TiketLoka](./docs/screenshots/00-loading-logo.png)

### 2. Beranda Publik (Hero Slider & Kategori)
Slider promosi dinamis dari CMS, pintasan 6 kategori event, daftar event unggulan, dan jadwal terdekat.

![Beranda TiketLoka](./docs/screenshots/01-landing-page.png)

### 3. Cek Pesanan & E-Ticket QR Digital
Pencarian aman (`order_code` + `customer_email`), kartu **E-Ticket Digital** ber-**QR Code asli** siap cetak, dilengkapi hiasan karakter 3D transparan ringan di layar desktop lebar.

![Cek Pesanan dan E-Ticket QR TiketLoka](./docs/screenshots/02-eticket-qr.png)

### 4. CMS Admin Panel (Terproteksi Supabase Auth & RLS)
Akses `/admin/*` dibatasi oleh autentikasi Supabase dan keanggotaan tabel `public.admin_profiles`.

![Login Admin CMS TiketLoka](./docs/screenshots/03-admin-login.png)

### 5. Monitoring Pesanan & Tombol *Resend n8n*
Admin dapat memantau status callback Midtrans, status pengiriman webhook n8n, dan mengirim ulang notifikasi dengan satu klik.

![Monitoring Pesanan dan Resend n8n](./docs/screenshots/04-admin-orders-n8n.png)

### 6. Workflow Automasi n8n (`Order Paid`)
Workflow siap import di [`n8n/workflow-order-paid.json`](./n8n/workflow-order-paid.json): `Webhook` → `Format Invoice & Messages` → `IF PAID` → **Email E-Ticket**, **Google Sheets**, & **Telegram**.

![Workflow Automasi n8n TiketLoka](./docs/screenshots/05-n8n-workflow.png)

### 7. Email Invoice & E-Ticket Otomatis (Gmail)
Begitu status pesanan `PAID`, pembeli langsung menerima email HTML rapi berisi rincian transaksi dan kode tiket unik.

![Email Invoice dan E-Ticket HTML di Gmail](./docs/screenshots/06-gmail-eticket.png)

---

## Arsitektur Sistem

```mermaid
flowchart LR
    U[Pengunjung] -->|Browse & Checkout| Next[Next.js 15 App Router]
    A[Admin CMS] -->|Supabase Auth + RLS| Next
    Next -->|Query & Storage| SB[(Supabase Postgres + Storage)]
    Next -->|Snap API| MT[Midtrans Sandbox]
    MT -->|Webhook SHA-512| WH[/api/webhooks/midtrans]
    WH -->|Atomic RPC: PAID & Kurangi Kuota| SB
    WH -->|POST Order Paid| N8N[n8n Workflow]
    A -->|Resend n8n| N8N
    N8N --> EM[Email E-Ticket]
    N8N --> GS[Google Sheets]
    N8N --> TG[Telegram Alert]
```

---

## Mulai Cepat (4 Langkah)

> Prasyarat: **Node.js ≥ 18.18** (disarankan Node 20/22 LTS), akun **Supabase**, **Midtrans Sandbox**, dan **n8n** (Cloud atau Docker/lokal).

```bash
# 1. Install dependensi
npm install

# 2. Salin template environment & isi kredensial Anda
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local

# 3. Jalankan supabase/schema.sql di Supabase SQL Editor
#    (otomatis membuat tabel, GRANT, RLS, RPC atomik, bucket Storage & seed data)

# 4. Jalankan server development
npm run dev
```

Buka:
- **Website Publik:** `http://localhost:3000` *(atau port lain bila 3000 sedang dipakai)*
- **Cek Pesanan (uji data seed):** kode `TKL-SEED-1001A1` · email `raka.pratama@example.com`
- **Admin CMS:** `http://localhost:3000/admin/login`
- **Health Check:** `http://localhost:3000/api/health`

---

## Panduan Konfigurasi Lengkap

<details>
<summary><b>1. Setup Akun Admin Supabase</b></summary>

1. Buat user di **Supabase Dashboard → Authentication → Users → Add User** (*Auto Confirm User* aktif), misalnya `admin@tiketloka.id`.
2. Daftarkan ke tabel `public.admin_profiles` lewat **SQL Editor**:
   ```sql
   INSERT INTO public.admin_profiles (user_id, email, full_name, role)
   SELECT id, email, 'Admin TiketLoka', 'super_admin'
   FROM auth.users
   WHERE email = 'admin@tiketloka.id'
   ON CONFLICT (user_id) DO NOTHING;
   ```
3. Ambil URL & API Keys sesuai panduan komentar di [`.env.example`](./.env.example):
   - **Project URL** → `Settings → Data API` (atau tombol **Connect**)
   - **Publishable key** (`sb_publishable_...` atau legacy `anon`) → `Settings → API Keys`
   - **Secret key** (`sb_secret_...` atau legacy `service_role`) → `Settings → API Keys`

</details>

<details>
<summary><b>2. Konfigurasi Midtrans Sandbox & Webhook</b></summary>

1. Login ke [dashboard.sandbox.midtrans.com](https://dashboard.sandbox.midtrans.com) (*Environment: **Sandbox***).
2. Di **Settings → Access Keys → General Credentials**:
   - Buat **Server Key** (*Snap Checkout = Write*, *Core API = Read* opsional) → `MIDTRANS_SERVER_KEY`
   - Salin **Client Key** *(klik ikon mata, jangan klik Regenerate)* → `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`
   - Salin **Signature Secret Key** untuk verifikasi SHA-512 webhook → `MIDTRANS_SIGNATURE_SECRET_KEY` *(fallback otomatis ke `MIDTRANS_SERVER_KEY` untuk akun versi lama)*
3. Di **Settings → Payment → Notification URL**:
   - Production (Vercel): `https://domain-anda.vercel.app/api/webhooks/midtrans`
   - Lokal: jalankan tunnel seperti **Pinggy** (`ssh -p 443 -R0:localhost:3002 a.pinggy.io`), **Cloudflare Tunnel**, atau **ngrok**, lalu tempel `https://<url-tunnel>/api/webhooks/midtrans`.
   - Endpoint sudah mendukung ping tombol **Test notification URL** (`payment_notif_test_*`) setelah signature SHA-512 lolos.
4. Uji bayar tanpa uang asli melalui [simulator.sandbox.midtrans.com](https://simulator.sandbox.midtrans.com).

</details>

<details>
<summary><b>3. Import & Aktivasi Workflow n8n</b></summary>

1. Di **n8n Cloud / self-hosted** → **Workflows → Import from File** → pilih [`n8n/workflow-order-paid.json`](./n8n/workflow-order-paid.json).
2. Hubungkan kredensial langsung di dalam dashboard n8n *(bukan di `.env.local`)*:
   - **Send Email E-Ticket:** SMTP Gmail (`smtp.gmail.com`, port `465`, SSL ON, *App Password* 16 karakter) + sesuaikan `From Email`.
   - **Log to Google Sheets:** hubungkan OAuth Google & siapkan sheet **`Orders`** dengan header baris 1:
     `order_code | event_title | customer_name | customer_email | customer_phone | quantity | total_amount | total_formatted | payment_status | payment_type | ticket_codes | paid_at | trigger_source`
   - **Send Telegram Alert:** isi Bot Token dari `@BotFather` & Chat ID dari `@userinfobot`.
3. Klik **Publish / Active**, lalu salin *Production URL* dari node **`Webhook Order Paid`** ke `N8N_WEBHOOK_URL` di `.env.local`.
4. Tes manual kapan saja lewat tombol **`Resend n8n`** di `/admin/orders`.

</details>

<details>
<summary><b>4. Struktur Folder & Tech Stack</b></summary>

```text
src/
├── app/
│   ├── (public)/                  # Beranda, Katalog Event, Detail, Checkout, Cek Pesanan + loading.tsx
│   ├── (admin)/admin/             # Login & CMS terproteksi (Dashboard, Events, Banners, Orders)
│   └── api/                       # REST API, Midtrans webhook, upload Storage, & n8n trigger
├── components/
│   ├── ui/                        # Reusable UI, NavigationLoader, TiketLokaLogoLoader, Skeleton
│   ├── public/                    # Navbar, Footer, HeroSlider, EventCard, CheckoutForm, TicketPassCard, AmbientBackdrop
│   └── admin/                     # Sidebar, StatCard, RevenueChart, EventsManager, BannersManager, OrdersManager
├── lib/                           # Supabase clients, Midtrans helper, n8n helper, auth, validation, format
└── types/database.ts              # Strict TypeScript interfaces & DTOs
public/images/                     # Karakter 3D PNG transparan (bebas lag)
docs/screenshots/                  # Gambar dokumentasi README
supabase/schema.sql                # Skema PostgreSQL, GRANT, RLS, RPC atomik & seed data
n8n/workflow-order-paid.json       # Export workflow n8n siap import
```

</details>

<details>
<summary><b>5. Referensi API</b></summary>

| Method | Endpoint | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Publik | Status kesiapan integrasi (boolean saja, tanpa secret) |
| `GET` | `/api/events` | Publik / Admin | Daftar event (`?includeAll=true` khusus admin) |
| `POST / PUT / DELETE` | `/api/events` & `/[id]` | Admin | CRUD event |
| `GET / POST / PUT / DELETE` | `/api/banners` & `/[id]` | Publik / Admin | Daftar & CRUD Hero Banner beranda |
| `POST` | `/api/upload` | Admin | Upload poster/banner ke Supabase Storage (`tiketloka-media`) |
| `POST` | `/api/checkout` | Publik | Validasi Zod, hitung harga di server, buat order & `snap_token` Midtrans |
| `POST` | `/api/orders/lookup` | Publik | Lookup aman berbasis `order_code` + `customer_email` |
| `GET` | `/api/orders` | Admin | Daftar seluruh pesanan dengan filter & pencarian |
| `POST` | `/api/webhooks/midtrans` | Midtrans | Verifikasi SHA-512 & nominal, RPC `PAID` atomik, trigger n8n |
| `POST` | `/api/n8n/trigger` | Admin | Kirim ulang payload pesanan secara manual ke n8n |

</details>

<details>
<summary><b>6. Kontrol Keamanan & Deploy Tanpa VPS</b></summary>

- **Server-authoritative pricing** — harga dihitung ulang di server dari database, bukan dari request browser.
- **Timing-safe SHA-512 webhook check** — menggunakan `crypto.timingSafeEqual` + validasi kesesuaian `gross_amount`.
- **Kuota atomik & idempoten** — RPC `process_order_payment_status` mengunci baris `FOR UPDATE` untuk mencegah *double-decrement* maupun kuota negatif.
- **RBAC ganda & RLS ketat** — `orders` tidak dapat dibaca anonim; seluruh akses admin divalidasi di middleware, route handler, dan RLS PostgreSQL.
- **Deploy Vercel:** push ke GitHub → import di [vercel.com](https://vercel.com) → masukkan env vars dari `.env.example` → arahkan `NEXT_PUBLIC_APP_URL` ke domain Vercel & `Notification URL` Midtrans ke `https://<domain-vercel>/api/webhooks/midtrans`.

</details>

---

### Perintah Pengembangan

```bash
npm run dev         # Menjalankan server development
npm run typecheck   # Pengecekan TypeScript strict
npm run lint        # Pengecekan ESLint
npm run build       # Build produksi
npm run start       # Menjalankan build produksi
```
