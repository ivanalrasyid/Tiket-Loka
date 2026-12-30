import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth";
import { eventSchema } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/env";
import type { EventCategory } from "@/types/database";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ data: [], warning: "Supabase belum dikonfigurasi." });
  }

  const { searchParams } = request.nextUrl;
  const includeAll = searchParams.get("includeAll") === "true";

  if (includeAll) {
    const auth = await requireAdminApi();
    if (auth.errorResponse) return auth.errorResponse;
  }

  const supabase = await createClient();
  let query = supabase.from("events").select("*");

  if (!includeAll) {
    query = query.eq("status", "published");
  }

  const category = searchParams.get("category");
  if (category && category !== "Semua") {
    query = query.eq("category", category as EventCategory);
  }

  const city = searchParams.get("city");
  if (city && city !== "Semua") {
    query = query.ilike("city", city);
  }

  if (searchParams.get("featured") === "true") {
    query = query.eq("is_featured", true);
  }

  const search = searchParams.get("search")?.trim();
  if (search) {
    const safe = search.replace(/[,%]/g, " ");
    query = query.or(
      `title.ilike.%${safe}%,city.ilike.%${safe}%,venue.ilike.%${safe}%`
    );
  }

  query = includeAll
    ? query.order("created_at", { ascending: false })
    : query.order("event_date", { ascending: true });

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = eventSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validasi data event gagal.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const availableQuota =
    typeof input.available_quota === "number"
      ? Math.min(input.available_quota, input.total_quota)
      : input.total_quota;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .insert({
      title: input.title,
      slug: input.slug,
      category: input.category as EventCategory,
      short_description: input.short_description,
      description: input.description,
      banner_url: input.banner_url || null,
      venue: input.venue,
      city: input.city,
      event_date: new Date(input.event_date).toISOString(),
      end_date: input.end_date ? new Date(input.end_date).toISOString() : null,
      organizer_name: input.organizer_name,
      price: input.price,
      total_quota: input.total_quota,
      available_quota: availableQuota,
      is_featured: input.is_featured,
      status: input.status,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Slug event sudah digunakan. Silakan gunakan slug lain." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
