import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAdmin, requireAdminApi } from "@/lib/auth";
import { eventSchema } from "@/lib/validation";
import type { EventCategory } from "@/types/database";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const isUuid = UUID_REGEX.test(id);

  let query = supabase.from("events").select("*");
  query = isUuid ? query.eq("id", id) : query.eq("slug", id);

  const { data, error } = await query.maybeSingle();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "Event tidak ditemukan." }, { status: 404 });
  }

  if (data.status !== "published") {
    const admin = await getCurrentAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Event tidak ditemukan." }, { status: 404 });
    }
  }

  return NextResponse.json({ data });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "ID event tidak valid." }, { status: 400 });
  }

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
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("events")
    .select("available_quota, total_quota")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Event tidak ditemukan." }, { status: 404 });
  }

  const availableQuota =
    typeof input.available_quota === "number"
      ? Math.min(input.available_quota, input.total_quota)
      : Math.min(existing.available_quota, input.total_quota);

  const { data, error } = await supabase
    .from("events")
    .update({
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
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Slug event sudah digunakan oleh event lain." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "ID event tidak valid." }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase.from("events").delete().eq("id", id);

  if (error) {
    if (error.code === "23503") {
      return NextResponse.json(
        {
          error:
            "Event tidak dapat dihapus karena sudah memiliki riwayat pesanan. Ubah status menjadi 'archived' sebagai gantinya.",
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, id });
}
