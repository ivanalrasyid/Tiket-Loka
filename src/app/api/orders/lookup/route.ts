import { NextRequest, NextResponse } from "next/server";
import { orderLookupSchema } from "@/lib/validation";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderWithEvent, PublicOrderLookupDTO } from "@/types/database";

export async function POST(request: NextRequest) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Konfigurasi server database belum lengkap." },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = orderLookupSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Masukkan kode pesanan dan email pembeli yang valid.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { order_code, customer_email } = parsed.data;
  const adminSupabase = createAdminClient();

  const { data, error } = await adminSupabase
    .from("orders")
    .select(
      "*, event:events(id, slug, title, venue, city, event_date, banner_url, category, organizer_name)"
    )
    .eq("order_code", order_code)
    .ilike("customer_email", customer_email)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json(
      { error: "Pesanan tidak ditemukan. Pastikan kode pesanan dan email sesuai." },
      { status: 404 }
    );
  }

  const order = data as unknown as OrderWithEvent;

  const dto: PublicOrderLookupDTO = {
    order_code: order.order_code,
    customer_name: order.customer_name,
    customer_email: order.customer_email,
    customer_phone: order.customer_phone,
    quantity: order.quantity,
    unit_price: order.unit_price,
    total_amount: order.total_amount,
    payment_status: order.payment_status,
    payment_type: order.payment_type,
    midtrans_snap_token: order.midtrans_snap_token,
    midtrans_redirect_url: order.midtrans_redirect_url,
    ticket_codes: order.ticket_codes ?? [],
    paid_at: order.paid_at,
    created_at: order.created_at,
    event: order.event
      ? {
          slug: order.event.slug,
          title: order.event.title,
          venue: order.event.venue,
          city: order.event.city,
          event_date: order.event.event_date,
          banner_url: order.event.banner_url,
          category: order.event.category,
          organizer_name: order.event.organizer_name,
        }
      : null,
  };

  return NextResponse.json({ data: dto });
}
