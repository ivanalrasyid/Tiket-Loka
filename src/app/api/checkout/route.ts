import { NextRequest, NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validation";
import { isMidtransConfigured, isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateOrderCode } from "@/lib/format";
import { createSnapTransaction } from "@/lib/midtrans";
import { dispatchOrderNotification } from "@/lib/n8n";
import type { CheckoutResponseDTO, OrderWithEvent } from "@/types/database";

export async function POST(request: NextRequest) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          "Konfigurasi Supabase (termasuk SUPABASE_SERVICE_ROLE_KEY) belum lengkap pada server.",
      },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Periksa kembali data pemesanan Anda.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const adminSupabase = createAdminClient();

  // Fetch authoritative event data from DB (never trust client price)
  const { data: event, error: eventError } = await adminSupabase
    .from("events")
    .select("*")
    .eq("id", input.event_id)
    .eq("status", "published")
    .maybeSingle();

  if (eventError || !event) {
    return NextResponse.json(
      { error: "Event tidak ditemukan atau sudah tidak tersedia." },
      { status: 404 }
    );
  }

  if (event.available_quota < input.quantity) {
    return NextResponse.json(
      {
        error:
          event.available_quota === 0
            ? "Maaf, tiket untuk event ini sudah habis terjual."
            : `Kuota tersisa hanya ${event.available_quota} tiket.`,
      },
      { status: 409 }
    );
  }

  const unitPrice = event.price;
  const totalAmount = unitPrice * input.quantity;
  const orderCode = generateOrderCode();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  // Handle FREE ticket flow without calling Midtrans
  if (totalAmount === 0) {
    const { data: createdOrder, error: insertError } = await adminSupabase
      .from("orders")
      .insert({
        order_code: orderCode,
        event_id: event.id,
        customer_name: input.customer_name,
        customer_email: input.customer_email,
        customer_phone: input.customer_phone,
        quantity: input.quantity,
        unit_price: 0,
        total_amount: 0,
        payment_status: "PENDING",
        payment_type: "free_ticket",
        expires_at: null,
      })
      .select("*")
      .single();

    if (insertError || !createdOrder) {
      return NextResponse.json(
        { error: "Gagal menyimpan pesanan gratis." },
        { status: 500 }
      );
    }

    const { data: rpcResult, error: rpcError } = await adminSupabase.rpc(
      "process_order_payment_status",
      {
        p_order_code: orderCode,
        p_target_status: "PAID",
        p_transaction_id: `FREE-${orderCode}`,
        p_payment_type: "free_ticket",
        p_fraud_status: "accept",
      }
    );

    if (rpcError) {
      return NextResponse.json(
        { error: `Gagal mengonfirmasi tiket gratis: ${rpcError.message}` },
        { status: 500 }
      );
    }

    const resultObj = rpcResult as { ticket_codes?: string[]; stock_conflict?: boolean } | null;

    const { data: enriched } = await adminSupabase
      .from("orders")
      .select(
        "*, event:events(id, slug, title, venue, city, event_date, banner_url, category, organizer_name)"
      )
      .eq("id", createdOrder.id)
      .maybeSingle();

    if (enriched && !resultObj?.stock_conflict) {
      await dispatchOrderNotification(
        enriched as unknown as OrderWithEvent,
        "free_checkout"
      ).catch(() => null);
    }

    const responseBody: CheckoutResponseDTO = {
      order_id: createdOrder.id,
      order_code: orderCode,
      payment_status: "PAID",
      total_amount: 0,
      snap_token: null,
      redirect_url: null,
      is_free: true,
      ticket_codes: resultObj?.ticket_codes ?? [],
    };

    return NextResponse.json({ data: responseBody }, { status: 201 });
  }

  // Paid ticket flow requires Midtrans Sandbox / Production keys
  if (!isMidtransConfigured()) {
    return NextResponse.json(
      {
        error:
          "Midtrans Sandbox belum dikonfigurasi. Isi MIDTRANS_SERVER_KEY dan NEXT_PUBLIC_MIDTRANS_CLIENT_KEY pada .env.local.",
      },
      { status: 503 }
    );
  }

  const { data: createdOrder, error: insertError } = await adminSupabase
    .from("orders")
    .insert({
      order_code: orderCode,
      event_id: event.id,
      customer_name: input.customer_name,
      customer_email: input.customer_email,
      customer_phone: input.customer_phone,
      quantity: input.quantity,
      unit_price: unitPrice,
      total_amount: totalAmount,
      payment_status: "PENDING",
      expires_at: expiresAt,
    })
    .select("*")
    .single();

  if (insertError || !createdOrder) {
    return NextResponse.json(
      { error: "Gagal membuat pesanan di database." },
      { status: 500 }
    );
  }

  try {
    const snap = await createSnapTransaction({
      orderCode,
      grossAmount: totalAmount,
      eventId: event.id,
      eventTitle: event.title,
      unitPrice,
      quantity: input.quantity,
      customerName: input.customer_name,
      customerEmail: input.customer_email,
      customerPhone: input.customer_phone,
    });

    await adminSupabase
      .from("orders")
      .update({
        midtrans_snap_token: snap.token,
        midtrans_redirect_url: snap.redirect_url,
      })
      .eq("id", createdOrder.id);

    const responseBody: CheckoutResponseDTO = {
      order_id: createdOrder.id,
      order_code: orderCode,
      payment_status: "PENDING",
      total_amount: totalAmount,
      snap_token: snap.token,
      redirect_url: snap.redirect_url,
      is_free: false,
      ticket_codes: [],
    };

    return NextResponse.json({ data: responseBody }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menghubungi Midtrans Snap API.";

    await adminSupabase
      .from("orders")
      .update({
        payment_status: "FAILED",
        notes: message,
      })
      .eq("id", createdOrder.id);

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
