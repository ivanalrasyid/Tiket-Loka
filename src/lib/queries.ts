import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type {
  DashboardStatsDTO,
  EventRow,
  HeroBannerRow,
  OrderWithEvent,
} from "@/types/database";

export async function getPublishedEvents(filters?: {
  search?: string;
  category?: string;
  city?: string;
  featured?: boolean;
  sort?: "date_asc" | "price_asc" | "price_desc" | "newest";
}): Promise<{ data: EventRow[]; configured: boolean; error: string | null }> {
  if (!isSupabaseConfigured()) {
    return { data: [], configured: false, error: null };
  }

  try {
    const supabase = await createClient();
    let query = supabase
      .from("events")
      .select("*")
      .eq("status", "published");

    if (filters?.category && filters.category !== "Semua") {
      query = query.eq("category", filters.category as EventRow["category"]);
    }

    if (filters?.city && filters.city !== "Semua") {
      query = query.ilike("city", filters.city);
    }

    if (filters?.featured) {
      query = query.eq("is_featured", true);
    }

    if (filters?.search?.trim()) {
      const q = filters.search.trim().replace(/[,%]/g, " ");
      query = query.or(
        `title.ilike.%${q}%,city.ilike.%${q}%,venue.ilike.%${q}%,short_description.ilike.%${q}%`
      );
    }

    switch (filters?.sort) {
      case "price_asc":
        query = query.order("price", { ascending: true });
        break;
      case "price_desc":
        query = query.order("price", { ascending: false });
        break;
      case "newest":
        query = query.order("created_at", { ascending: false });
        break;
      default:
        query = query.order("event_date", { ascending: true });
        break;
    }

    const { data, error } = await query;
    if (error) {
      return { data: [], configured: true, error: error.message };
    }
    return { data: data ?? [], configured: true, error: null };
  } catch (err) {
    return {
      data: [],
      configured: true,
      error: err instanceof Error ? err.message : "Gagal memuat daftar event.",
    };
  }
}

export async function getPublishedEventBySlug(
  slug: string
): Promise<{ data: EventRow | null; configured: boolean; error: string | null }> {
  if (!isSupabaseConfigured()) {
    return { data: null, configured: false, error: null };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error) {
      return { data: null, configured: true, error: error.message };
    }
    return { data, configured: true, error: null };
  } catch (err) {
    return {
      data: null,
      configured: true,
      error: err instanceof Error ? err.message : "Gagal memuat detail event.",
    };
  }
}

export async function getActiveHeroBanners(): Promise<{
  data: HeroBannerRow[];
  configured: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { data: [], configured: false };
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("hero_banners")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    return { data: data ?? [], configured: true };
  } catch {
    return { data: [], configured: true };
  }
}

export async function getAvailableCities(): Promise<string[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("events")
      .select("city")
      .eq("status", "published");

    const unique = new Set<string>();
    (data ?? []).forEach((row) => {
      if (row.city) unique.add(row.city);
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b, "id"));
  } catch {
    return [];
  }
}

export async function getAdminDashboardStats(): Promise<DashboardStatsDTO> {
  const supabase = await createClient();

  const [ordersRes, eventsRes] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "*, event:events(id, slug, title, venue, city, event_date, banner_url, category, organizer_name)"
      )
      .order("created_at", { ascending: false }),
    supabase.from("events").select("*").order("created_at", { ascending: false }),
  ]);

  const orders = (ordersRes.data ?? []) as unknown as OrderWithEvent[];
  const events = eventsRes.data ?? [];

  const paidOrders = orders.filter((o) => o.payment_status === "PAID");
  const pendingOrders = orders.filter((o) => o.payment_status === "PENDING");
  const n8nFailedCount = orders.filter((o) => o.n8n_last_status === "failed").length;

  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.total_amount, 0);
  const totalTicketsSold = paidOrders.reduce((sum, o) => sum + o.quantity, 0);
  const activeEvents = events.filter((e) => e.status === "published").length;
  const conversionRate =
    orders.length > 0 ? Math.round((paidOrders.length / orders.length) * 100) : 0;

  // Build 14-day revenue & orders chart series (Asia/Jakarta date keys)
  const dateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  });
  const labelFormatter = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Jakarta",
  });

  const dailyMap = new Map<string, { label: string; revenue: number; orders: number }>();
  const now = new Date();
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 86_400_000);
    const key = dateKeyFormatter.format(d);
    dailyMap.set(key, {
      label: labelFormatter.format(d),
      revenue: 0,
      orders: 0,
    });
  }

  for (const order of orders) {
    const key = dateKeyFormatter.format(new Date(order.created_at));
    const bucket = dailyMap.get(key);
    if (!bucket) continue;
    bucket.orders += 1;
    if (order.payment_status === "PAID") {
      bucket.revenue += order.total_amount;
    }
  }

  const dailySeries = Array.from(dailyMap.entries()).map(([date, val]) => ({
    date,
    ...val,
  }));

  // Top events by paid revenue
  const eventPerfMap = new Map<
    string,
    {
      event_id: string;
      title: string;
      city: string;
      tickets_sold: number;
      total_quota: number;
      revenue: number;
    }
  >();

  for (const ev of events) {
    eventPerfMap.set(ev.id, {
      event_id: ev.id,
      title: ev.title,
      city: ev.city,
      tickets_sold: 0,
      total_quota: ev.total_quota,
      revenue: 0,
    });
  }

  for (const order of paidOrders) {
    const perf = eventPerfMap.get(order.event_id);
    if (!perf) continue;
    perf.tickets_sold += order.quantity;
    perf.revenue += order.total_amount;
  }

  const topEvents = Array.from(eventPerfMap.values())
    .sort((a, b) => b.revenue - a.revenue || b.tickets_sold - a.tickets_sold)
    .slice(0, 5);

  return {
    total_revenue: totalRevenue,
    total_tickets_sold: totalTicketsSold,
    total_orders: orders.length,
    paid_orders: paidOrders.length,
    pending_orders: pendingOrders.length,
    active_events: activeEvents,
    n8n_failed_count: n8nFailedCount,
    conversion_rate: conversionRate,
    daily_series: dailySeries,
    top_events: topEvents,
    recent_orders: orders.slice(0, 6),
  };
}
