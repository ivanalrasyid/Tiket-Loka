-- =====================================================================
-- TiketLoka Database Schema (Supabase / PostgreSQL)
-- Run this entire script in Supabase Dashboard -> SQL Editor
-- Includes: Tables, Indexes, Triggers, Atomic RPC, RLS Policies,
--           Storage Bucket Policies, and Initial Seed Data.
-- =====================================================================

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Tables
-- ---------------------------------------------------------------------

-- Admin whitelist linked to Supabase Auth users
CREATE TABLE IF NOT EXISTS public.admin_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT 'Administrator',
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Event catalog
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN (
      'Konser & Musik',
      'Seminar & Workshop',
      'Olahraga',
      'Festival & Budaya',
      'Teknologi',
      'Komedi & Teater'
    )
  ),
  short_description TEXT NOT NULL,
  description TEXT NOT NULL,
  banner_url TEXT,
  venue TEXT NOT NULL,
  city TEXT NOT NULL,
  event_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ,
  organizer_name TEXT NOT NULL DEFAULT 'TiketLoka Partner',
  price INTEGER NOT NULL CHECK (price >= 0),
  total_quota INTEGER NOT NULL CHECK (total_quota >= 1),
  available_quota INTEGER NOT NULL CHECK (available_quota >= 0 AND available_quota <= total_quota),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Homepage Hero Banners / Announcements CMS
CREATE TABLE IF NOT EXISTS public.hero_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  badge_text TEXT,
  image_url TEXT NOT NULL,
  cta_label TEXT NOT NULL DEFAULT 'Lihat Event',
  cta_url TEXT NOT NULL DEFAULT '/events',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Orders & Midtrans Payment Tracking
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE RESTRICT,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity >= 1 AND quantity <= 10),
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  total_amount INTEGER NOT NULL CHECK (total_amount >= 0),
  payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (
    payment_status IN ('PENDING', 'PAID', 'FAILED', 'EXPIRED', 'CANCELLED', 'REFUNDED')
  ),
  payment_type TEXT,
  midtrans_transaction_id TEXT,
  midtrans_snap_token TEXT,
  midtrans_redirect_url TEXT,
  midtrans_fraud_status TEXT,
  ticket_codes TEXT[] NOT NULL DEFAULT '{}',
  stock_conflict BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  paid_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  n8n_notified_at TIMESTAMPTZ,
  n8n_last_status TEXT CHECK (n8n_last_status IN ('sent', 'failed', 'skipped')),
  n8n_attempts INTEGER NOT NULL DEFAULT 0,
  n8n_last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Webhook & Integration Audit Logs (Midtrans + n8n)
CREATE TABLE IF NOT EXISTS public.webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL CHECK (source IN ('midtrans', 'n8n', 'system')),
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  order_code TEXT,
  event_type TEXT NOT NULL,
  status_code INTEGER,
  is_success BOOLEAN NOT NULL DEFAULT FALSE,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Indexes
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_events_status_date ON public.events (status, event_date ASC);
CREATE INDEX IF NOT EXISTS idx_events_category ON public.events (category);
CREATE INDEX IF NOT EXISTS idx_events_featured ON public.events (is_featured, status);
CREATE INDEX IF NOT EXISTS idx_hero_banners_active_sort ON public.hero_banners (is_active, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_orders_event_id ON public.orders (event_id);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON public.orders (payment_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_email_lower ON public.orders (LOWER(customer_email));
CREATE INDEX IF NOT EXISTS idx_webhook_logs_order_created ON public.webhook_logs (order_id, created_at DESC);

-- 4. Updated At Trigger
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_events_updated_at ON public.events;
CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_hero_banners_updated_at ON public.hero_banners;
CREATE TRIGGER trg_hero_banners_updated_at
  BEFORE UPDATE ON public.hero_banners
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Authorization Helper
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles
    WHERE user_id = auth.uid()
  );
$$;

-- 6. Atomic Order Payment Status & Quota Deduction RPC
--    Called ONLY from server-side Route Handlers using service_role.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_order_payment_status(
  p_order_code TEXT,
  p_target_status TEXT,
  p_transaction_id TEXT DEFAULT NULL,
  p_payment_type TEXT DEFAULT NULL,
  p_fraud_status TEXT DEFAULT NULL,
  p_paid_at TIMESTAMPTZ DEFAULT NOW()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_event public.events%ROWTYPE;
  v_tickets TEXT[];
  v_suffix TEXT;
  v_idx INTEGER;
  v_stock_conflict BOOLEAN := FALSE;
  v_notes TEXT;
BEGIN
  -- Lock order row for idempotent processing
  SELECT *
  INTO v_order
  FROM public.orders
  WHERE order_code = p_order_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'found', FALSE,
      'transitioned', FALSE,
      'message', 'Order not found'
    );
  END IF;

  -- Guard valid target states
  IF p_target_status NOT IN ('PENDING', 'PAID', 'FAILED', 'EXPIRED', 'CANCELLED', 'REFUNDED') THEN
    RAISE EXCEPTION 'Invalid target status: %', p_target_status;
  END IF;

  -- PAID transition (atomic quota deduction + ticket generation)
  IF p_target_status = 'PAID' THEN
    IF v_order.payment_status = 'PAID' THEN
      RETURN jsonb_build_object(
        'found', TRUE,
        'transitioned', FALSE,
        'already_paid', TRUE,
        'stock_conflict', v_order.stock_conflict,
        'order_id', v_order.id,
        'order_code', v_order.order_code,
        'payment_status', v_order.payment_status,
        'ticket_codes', v_order.ticket_codes
      );
    END IF;

    IF v_order.payment_status = 'REFUNDED' THEN
      RETURN jsonb_build_object(
        'found', TRUE,
        'transitioned', FALSE,
        'already_paid', FALSE,
        'order_id', v_order.id,
        'order_code', v_order.order_code,
        'payment_status', v_order.payment_status,
        'message', 'Refunded order cannot transition back to PAID'
      );
    END IF;

    SELECT *
    INTO v_event
    FROM public.events
    WHERE id = v_order.event_id
    FOR UPDATE;

    -- Build deterministic unique e-ticket codes from order suffix
    v_suffix := UPPER(REPLACE(RIGHT(v_order.order_code, 6), '-', ''));
    v_tickets := ARRAY[]::TEXT[];
    FOR v_idx IN 1..v_order.quantity LOOP
      v_tickets := array_append(
        v_tickets,
        'TKT-' || v_suffix || '-' || LPAD(v_idx::TEXT, 2, '0')
      );
    END LOOP;

    IF v_event.available_quota >= v_order.quantity THEN
      UPDATE public.events
      SET available_quota = available_quota - v_order.quantity
      WHERE id = v_event.id;
      v_stock_conflict := FALSE;
      v_notes := v_order.notes;
    ELSE
      -- Never allow negative quota; flag for manual refund/review
      v_stock_conflict := TRUE;
      v_notes := COALESCE(v_order.notes || E'\n', '') ||
        'PERINGATAN: Pembayaran diterima namun kuota event tidak mencukupi (tersisa ' ||
        v_event.available_quota || '). Mohon tindak lanjuti refund atau penambahan kuota.';
    END IF;

    UPDATE public.orders
    SET
      payment_status = 'PAID',
      payment_type = COALESCE(p_payment_type, payment_type),
      midtrans_transaction_id = COALESCE(p_transaction_id, midtrans_transaction_id),
      midtrans_fraud_status = COALESCE(p_fraud_status, midtrans_fraud_status),
      ticket_codes = v_tickets,
      stock_conflict = v_stock_conflict,
      notes = v_notes,
      paid_at = COALESCE(paid_at, p_paid_at)
    WHERE id = v_order.id
    RETURNING * INTO v_order;

    RETURN jsonb_build_object(
      'found', TRUE,
      'transitioned', TRUE,
      'already_paid', FALSE,
      'stock_conflict', v_order.stock_conflict,
      'order_id', v_order.id,
      'order_code', v_order.order_code,
      'payment_status', v_order.payment_status,
      'ticket_codes', v_order.ticket_codes
    );
  END IF;

  -- REFUNDED transition (restore quota if previously PAID without conflict)
  IF p_target_status = 'REFUNDED' THEN
    IF v_order.payment_status = 'PAID' AND NOT v_order.stock_conflict THEN
      UPDATE public.events
      SET available_quota = LEAST(total_quota, available_quota + v_order.quantity)
      WHERE id = v_order.event_id;
    END IF;

    UPDATE public.orders
    SET
      payment_status = 'REFUNDED',
      payment_type = COALESCE(p_payment_type, payment_type),
      midtrans_transaction_id = COALESCE(p_transaction_id, midtrans_transaction_id),
      midtrans_fraud_status = COALESCE(p_fraud_status, midtrans_fraud_status)
    WHERE id = v_order.id
    RETURNING * INTO v_order;

    RETURN jsonb_build_object(
      'found', TRUE,
      'transitioned', TRUE,
      'order_id', v_order.id,
      'order_code', v_order.order_code,
      'payment_status', v_order.payment_status
    );
  END IF;

  -- Never overwrite a PAID or REFUNDED order with PENDING/EXPIRED/CANCELLED/FAILED
  IF v_order.payment_status IN ('PAID', 'REFUNDED') THEN
    RETURN jsonb_build_object(
      'found', TRUE,
      'transitioned', FALSE,
      'order_id', v_order.id,
      'order_code', v_order.order_code,
      'payment_status', v_order.payment_status,
      'message', 'Terminal state preserved'
    );
  END IF;

  UPDATE public.orders
  SET
    payment_status = p_target_status,
    payment_type = COALESCE(p_payment_type, payment_type),
    midtrans_transaction_id = COALESCE(p_transaction_id, midtrans_transaction_id),
    midtrans_fraud_status = COALESCE(p_fraud_status, midtrans_fraud_status)
  WHERE id = v_order.id
  RETURNING * INTO v_order;

  RETURN jsonb_build_object(
    'found', TRUE,
    'transitioned', TRUE,
    'order_id', v_order.id,
    'order_code', v_order.order_code,
    'payment_status', v_order.payment_status
  );
END;
$$;

-- Restrict RPC strictly to service_role
REVOKE ALL ON FUNCTION public.process_order_payment_status(TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_order_payment_status(TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ) TO service_role;

-- 7. Schema & Table Grants + Row Level Security (RLS)
-- ---------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON TABLE public.events TO anon, authenticated;
GRANT SELECT ON TABLE public.hero_banners TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON TABLE public.events TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.hero_banners TO authenticated;
GRANT SELECT ON TABLE public.admin_profiles TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.orders TO authenticated;
GRANT SELECT ON TABLE public.webhook_logs TO authenticated;

GRANT ALL PRIVILEGES ON TABLE
  public.admin_profiles,
  public.events,
  public.hero_banners,
  public.orders,
  public.webhook_logs
TO service_role;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_logs ENABLE ROW LEVEL SECURITY;

-- admin_profiles: user may read their own row only
DROP POLICY IF EXISTS "Admins can read own profile" ON public.admin_profiles;
CREATE POLICY "Admins can read own profile"
  ON public.admin_profiles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- events: public reads published events; admins have full CRUD
DROP POLICY IF EXISTS "Public can view published events" ON public.events;
CREATE POLICY "Public can view published events"
  ON public.events
  FOR SELECT
  TO anon, authenticated
  USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Admins can insert events" ON public.events;
CREATE POLICY "Admins can insert events"
  ON public.events
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update events" ON public.events;
CREATE POLICY "Admins can update events"
  ON public.events
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete events" ON public.events;
CREATE POLICY "Admins can delete events"
  ON public.events
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- hero_banners: public reads active banners; admins have full CRUD
DROP POLICY IF EXISTS "Public can view active banners" ON public.hero_banners;
CREATE POLICY "Public can view active banners"
  ON public.hero_banners
  FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can insert banners" ON public.hero_banners;
CREATE POLICY "Admins can insert banners"
  ON public.hero_banners
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update banners" ON public.hero_banners;
CREATE POLICY "Admins can update banners"
  ON public.hero_banners
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete banners" ON public.hero_banners;
CREATE POLICY "Admins can delete banners"
  ON public.hero_banners
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- orders: NO anonymous public select (public lookup runs server-side with email + order_code)
DROP POLICY IF EXISTS "Admins can read all orders" ON public.orders;
CREATE POLICY "Admins can read all orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Admins can update orders"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- webhook_logs: admins read-only (writes happen via service_role)
DROP POLICY IF EXISTS "Admins can read webhook logs" ON public.webhook_logs;
CREATE POLICY "Admins can read webhook logs"
  ON public.webhook_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 8. Storage Bucket & Policies (tiketloka-media)
-- ---------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'tiketloka-media',
  'tiketloka-media',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read tiketloka-media" ON storage.objects;
CREATE POLICY "Public read tiketloka-media"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'tiketloka-media');

DROP POLICY IF EXISTS "Admins upload tiketloka-media" ON storage.objects;
CREATE POLICY "Admins upload tiketloka-media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'tiketloka-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins update tiketloka-media" ON storage.objects;
CREATE POLICY "Admins update tiketloka-media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'tiketloka-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins delete tiketloka-media" ON storage.objects;
CREATE POLICY "Admins delete tiketloka-media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'tiketloka-media' AND public.is_admin());

-- 9. Seed Data (Idempotent)
-- ---------------------------------------------------------------------
INSERT INTO public.events (
  id, slug, title, category, short_description, description, banner_url,
  venue, city, event_date, end_date, organizer_name, price,
  total_quota, available_quota, is_featured, status
)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'senja-akustik-jakarta-2027',
    'Senja Akustik Jakarta 2027',
    'Konser & Musik',
    'Malam musik akustik intim di taman terbuka bersama lima musisi indie papan atas Indonesia.',
    E'Senja Akustik Jakarta kembali hadir dengan panggung 360 derajat di tengah ruang hijau kota. Nikmati aransemen akustik eksklusif, zona kuliner artisan, dan instalasi cahaya hangat sepanjang malam.\n\nFasilitas tiket termasuk:\n- Akses area festival utama mulai pukul 16.00 WIB\n- E-Ticket QR instan dengan jalur fast check-in\n- Free tumbler refill water station di seluruh area venue\n\nCatatan: Harap membawa identitas resmi yang sesuai dengan nama pemesan saat penukaran wristband di lokasi.',
    'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80',
    'Hutan Kota GBK',
    'Jakarta',
    NOW() + INTERVAL '14 days',
    NOW() + INTERVAL '14 days' + INTERVAL '5 hours',
    'Nusantara Live Productions',
    275000,
    300,
    296,
    TRUE,
    'published'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'nusantara-ai-product-summit-2027',
    'Nusantara AI & Product Summit 2027',
    'Teknologi',
    'Konferensi praktisi AI, software architect, dan product leader terbesar di Indonesia.',
    E'Pelajari implementasi nyata AI Agent, RAG production pipeline, dan arsitektur cloud-native langsung dari VP Engineering dan Founder startup Asia Tenggara.\n\nAgenda utama:\n- 6 Keynote Sessions & 12 Technical Tracks\n- Live Automation Lab dengan n8n, Supabase & Next.js\n- Networking Lunch & Career Showcase\n- E-Certificate resmi dan rekaman seluruh sesi\n\nCocok untuk software engineer, product manager, UI/UX designer, hingga mahasiswa tingkat akhir.',
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=80',
    'Balai Kartini Expo Hall',
    'Jakarta',
    NOW() + INTERVAL '21 days',
    NOW() + INTERVAL '21 days' + INTERVAL '8 hours',
    'DevNusa Community',
    185000,
    250,
    247,
    TRUE,
    'published'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'bandung-creative-workshop-week',
    'Bandung Creative Design & Branding Workshop',
    'Seminar & Workshop',
    'Workshop intensif sehari penuh membangun identitas visual digital dan portofolio berkelas.',
    E'Sesi praktik langsung dipandu oleh creative director studio desain terkemuka di Bandung. Peserta akan merancang mini brand guideline dari riset audiens hingga prototipe UI interaktif.\n\nYang perlu dibawa:\n- Laptop dengan Figma terpasang\n- Referensi proyek pribadi atau UMKM yang ingin di-rebrand\n\nTermasuk coffee break, makan siang, worksheet digital, dan mentoring 1-on-1.',
    'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1400&q=80',
    'Creative Hub Braga',
    'Bandung',
    NOW() + INTERVAL '9 days',
    NOW() + INTERVAL '9 days' + INTERVAL '6 hours',
    'Karya Ruang Studio',
    120000,
    80,
    78,
    TRUE,
    'published'
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'bali-sunrise-half-marathon-2027',
    'Bali Sunrise Half Marathon 2027',
    'Olahraga',
    'Lari 5K, 10K, dan 21K menyusuri pesisir Sanur dengan panorama matahari terbit yang memukau.',
    E'Rute datar bersertifikat yang ramah bagi pelari pemula maupun pengejar personal best. Flag-off dilakukan tepat sebelum fajar menyapa garis pantai Sanur.\n\nRace pack mencakup:\n- Jersey lari dry-fit edisi terbatas\n- Finisher medal logam tempa\n- Timing chip akurat & e-certificate hasil lari\n- Hidrasi di setiap 2,5 KM dan layanan medis siaga',
    'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=1400&q=80',
    'Pantai Matahari Terbit, Sanur',
    'Denpasar',
    NOW() + INTERVAL '35 days',
    NOW() + INTERVAL '35 days' + INTERVAL '5 hours',
    'LariPesisir Indonesia',
    350000,
    500,
    498,
    FALSE,
    'published'
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'festival-kuliner-budaya-jogja',
    'Festival Kuliner & Budaya Jogja',
    'Festival & Budaya',
    'Perayaan tiga hari kuliner legendaris, pertunjukan gamelan kontemporer, dan pasar kriya lokal.',
    E'Lebih dari 60 tenant kuliner pilihan Nusantara berpadu dengan panggung seni tari modern, workshop membatik tulis, dan instalasi lampion malam.\n\nTiket masuk memberikan akses ke seluruh zona panggung utama dan voucher potongan Rp25.000 di booth UMKM bertanda khusus.',
    'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1400&q=80',
    'Alun-Alun Kidul Pavilion',
    'Yogyakarta',
    NOW() + INTERVAL '18 days',
    NOW() + INTERVAL '20 days',
    'Jogja Heritage Collective',
    75000,
    400,
    400,
    FALSE,
    'published'
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'malam-standup-tawa-surabaya',
    'Malam Stand-Up: Tawa Tanpa Jeda Surabaya',
    'Komedi & Teater',
    'Tur spesial stand-up comedy dengan materi segar, observasi kocak, dan bintang tamu kejutan.',
    E'Siapkan tenaga untuk tertawa selama 120 menit penuh bersama lineup komika favorit Jawa Timur dan guest star nasional.\n\nGate dibuka pukul 19.00 WIB, pertunjukan dimulai tepat pukul 20.00 WIB. Tempat duduk bersifat free seating sesuai kategori tiket.',
    'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1400&q=80',
    'Ciputra Hall Theater',
    'Surabaya',
    NOW() + INTERVAL '12 days',
    NOW() + INTERVAL '12 days' + INTERVAL '2 hours',
    'Panggung Tawa Entertainment',
    150000,
    180,
    180,
    FALSE,
    'published'
  ),
  (
    '11111111-1111-4111-8111-111111111107',
    'klinik-karier-nextjs-supabase-gratis',
    'Webinar & Klinik Karier Full-Stack Modern (Gratis)',
    'Teknologi',
    'Sesi interaktif gratis membangun portofolio e-ticketing end-to-end dengan Next.js, Supabase & n8n.',
    E'Sesi khusus mahasiswa dan career switcher untuk mempelajari praktik terbaik membangun aplikasi full-stack siap produksi tanpa biaya server VPS mahal.\n\nPeserta terdaftar akan menerima tautan akses ruang siaran dan template checklist proyek melalui email setelah registrasi berhasil.',
    'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1400&q=80',
    'Live Online Session (Zoom)',
    'Online',
    NOW() + INTERVAL '6 days',
    NOW() + INTERVAL '6 days' + INTERVAL '2 hours',
    'TiketLoka Academy',
    0,
    200,
    199,
    FALSE,
    'published'
  ),
  (
    '11111111-1111-4111-8111-111111111108',
    'midnight-electronic-showcase-draft',
    'Midnight Electronic Showcase (Draft Internal)',
    'Konser & Musik',
    'Event draft internal untuk pengujian filter status pada CMS Admin Panel.',
    'Event ini masih berstatus draft sehingga hanya terlihat di CMS Admin Panel dan tidak tampil di katalog publik.',
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=80',
    'Studio X Kemang',
    'Jakarta',
    NOW() + INTERVAL '45 days',
    NOW() + INTERVAL '45 days' + INTERVAL '4 hours',
    'Nusantara Live Productions',
    450000,
    150,
    150,
    FALSE,
    'draft'
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.hero_banners (
  id, title, subtitle, badge_text, image_url, cta_label, cta_url, sort_order, is_active
)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    'Temukan Konser & Pengalaman Terbaik di Kotamu',
    'Beli tiket digital resmi secara instan lewat Midtrans. E-Ticket QR langsung terkirim otomatis ke emailmu dalam hitungan detik.',
    'PILIHAN MINGGU INI',
    'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1600&q=80',
    'Jelajahi Event',
    '/events',
    1,
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'Nusantara AI & Product Summit 2027',
    'Bergabung dengan 250+ engineer & product builder di Jakarta. Termasuk live lab automasi Supabase, Next.js, dan n8n.',
    'EARLY BIRD TERBATAS',
    'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1600&q=80',
    'Pesan Tiket Summit',
    '/events/nusantara-ai-product-summit-2027',
    2,
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'Belajar & Berkarya Tanpa Batas',
    'Dari workshop desain kreatif di Bandung hingga marathon pesisir Sanur—semua tiket ada dalam satu platform cepat dan transparan.',
    'EVENT BARU',
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&q=80',
    'Lihat Kategori Seminar',
    '/events?category=Seminar%20%26%20Workshop',
    3,
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

-- Sample historical orders for rich initial Admin Dashboard metrics
INSERT INTO public.orders (
  id, order_code, event_id, customer_name, customer_email, customer_phone,
  quantity, unit_price, total_amount, payment_status, payment_type,
  midtrans_transaction_id, ticket_codes, paid_at, n8n_notified_at,
  n8n_last_status, n8n_attempts, created_at
)
VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    'TKL-SEED-1001A1',
    '11111111-1111-4111-8111-111111111101',
    'Raka Pratama',
    'raka.pratama@example.com',
    '081234567801',
    2,
    275000,
    550000,
    'PAID',
    'qris',
    'sb-tx-seed-1001',
    ARRAY['TKT-1001A1-01', 'TKT-1001A1-02'],
    NOW() - INTERVAL '5 days',
    NOW() - INTERVAL '5 days',
    'sent',
    1,
    NOW() - INTERVAL '5 days'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    'TKL-SEED-1002B2',
    '11111111-1111-4111-8111-111111111102',
    'Nadia Kusuma',
    'nadia.kusuma@example.com',
    '081234567802',
    3,
    185000,
    555000,
    'PAID',
    'bank_transfer',
    'sb-tx-seed-1002',
    ARRAY['TKT-1002B2-01', 'TKT-1002B2-02', 'TKT-1002B2-03'],
    NOW() - INTERVAL '3 days',
    NOW() - INTERVAL '3 days',
    'sent',
    1,
    NOW() - INTERVAL '3 days'
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    'TKL-SEED-1003C3',
    '11111111-1111-4111-8111-111111111103',
    'Dimas Saputra',
    'dimas.saputra@example.com',
    '081234567803',
    2,
    120000,
    240000,
    'PAID',
    'gopay',
    'sb-tx-seed-1003',
    ARRAY['TKT-1003C3-01', 'TKT-1003C3-02'],
    NOW() - INTERVAL '2 days',
    NULL,
    'failed',
    1,
    NOW() - INTERVAL '2 days'
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    'TKL-SEED-1004D4',
    '11111111-1111-4111-8111-111111111104',
    'Sinta Wijaya',
    'sinta.wijaya@example.com',
    '081234567804',
    2,
    350000,
    700000,
    'PAID',
    'echannel',
    'sb-tx-seed-1004',
    ARRAY['TKT-1004D4-01', 'TKT-1004D4-02'],
    NOW() - INTERVAL '1 day',
    NOW() - INTERVAL '1 day',
    'sent',
    1,
    NOW() - INTERVAL '1 day'
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    'TKL-SEED-1005E5',
    '11111111-1111-4111-8111-111111111101',
    'Budi Santoso',
    'budi.santoso@example.com',
    '081234567805',
    2,
    275000,
    550000,
    'PENDING',
    NULL,
    NULL,
    ARRAY[]::TEXT[],
    NULL,
    NULL,
    NULL,
    0,
    NOW() - INTERVAL '6 hours'
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    'TKL-SEED-1006F6',
    '11111111-1111-4111-8111-111111111106',
    'Ayu Lestari',
    'ayu.lestari@example.com',
    '081234567806',
    1,
    150000,
    150000,
    'EXPIRED',
    'qris',
    'sb-tx-seed-1006',
    ARRAY[]::TEXT[],
    NULL,
    NULL,
    NULL,
    0,
    NOW() - INTERVAL '4 days'
  )
ON CONFLICT (order_code) DO NOTHING;

-- 10. Promote Your First Admin User (Run AFTER creating user in Supabase Auth)
-- ---------------------------------------------------------------------
-- INSERT INTO public.admin_profiles (user_id, email, full_name, role)
-- SELECT id, email, 'Admin TiketLoka', 'super_admin'
-- FROM auth.users
-- WHERE email = 'admin@tiketloka.id'
-- ON CONFLICT (user_id) DO NOTHING;
