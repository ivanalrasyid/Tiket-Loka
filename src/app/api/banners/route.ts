import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth";
import { heroBannerSchema } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/env";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ data: [] });
  }

  const includeAll = request.nextUrl.searchParams.get("includeAll") === "true";
  if (includeAll) {
    const auth = await requireAdminApi();
    if (auth.errorResponse) return auth.errorResponse;
  }

  const supabase = await createClient();
  let query = supabase.from("hero_banners").select("*");

  if (!includeAll) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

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

  const parsed = heroBannerSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validasi data banner gagal.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("hero_banners")
    .insert({
      title: input.title,
      subtitle: input.subtitle,
      badge_text: input.badge_text || null,
      image_url: input.image_url,
      cta_label: input.cta_label,
      cta_url: input.cta_url,
      sort_order: input.sort_order,
      is_active: input.is_active,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
