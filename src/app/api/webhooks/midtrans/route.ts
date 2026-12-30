import { NextRequest, NextResponse } from "next/server";
import { midtransWebhookSchema } from "@/lib/validation";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { mapMidtransStatus, verifySignatureKey } from "@/lib/midtrans";
import { dispatchOrderNotification } from "@/lib/n8n";
import type { Json, OrderWithEvent } from "@/types/database";

interface ProcessOrderRpcResult {
  found: boolean;
  transitioned: boolean;
  already_paid?: boolean;
  stock_conflict?: boolean;
  order_id?: string;
  order_code?: string;
  payment_status?: string;
  ticket_codes?: string[];
  message?: string;
}

export async function POST(request: NextRequest) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Konfigurasi Supabase service role belum tersedia." },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = midtransWebhookSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Struktur payload webhook Midtrans tidak valid." },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const adminSupabase = createAdminClient();

  // 1. Verify Midtrans SHA-512 signature_key (timing-safe)
  const isSignatureValid = verifySignatureKey({
    orderId: payload.order_id,
    statusCode: payload.status_code,
    grossAmount: payload.gross_amount,
    signatureKey: payload.signature_key,
  });

  if (!isSignatureValid) {
    await adminSupabase.from("webhook_logs").insert({
      source: "midtrans",
      order_code: payload.order_id,
      event_type: `invalid_signature:${payload.transaction_status}`,
      status_code: 403,
      is_success: false,
      payload: payload as unknown as Json,
      error_message: "Signature key Midtrans tidak cocok.",
    });

    return NextResponse.json(
      { error: "Invalid Midtrans signature key." },
      { status: 403 }
    );
  }

  // 2. Acknowledge Midtrans Dashboard "Test notification URL" ping (after SHA-512 passes)
  if (payload.order_id.startsWith("payment_notif_test_")) {
    await adminSupabase.from("webhook_logs").insert({
      source: "midtrans",
      order_code: payload.order_id,
      event_type: "test_notification_ok",
      status_code: 200,
      is_success: true,
      payload: payload as unknown as Json,
      error_message: null,
    });

    return NextResponse.json({
      received: true,
      test_notification: true,
      order_code: payload.order_id,
    });
  }

  // 3. Fetch order and verify gross_amount matches authoritative DB amount
  const { data: order } = await adminSupabase
    .from("orders")
    .select("id, order_code, total_amount")
    .eq("order_code", payload.order_id)
    .maybeSingle();

  if (!order) {
    await adminSupabase.from("webhook_logs").insert({
      source: "midtrans",
      order_code: payload.order_id,
      event_type: `order_not_found:${payload.transaction_status}`,
      status_code: 404,
      is_success: false,
      payload: payload as unknown as Json,
      error_message: "Order tidak ditemukan di database.",
    });

    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const grossAmountNumeric = Math.round(Number(payload.gross_amount));
  if (!Number.isFinite(grossAmountNumeric) || grossAmountNumeric !== order.total_amount) {
    await adminSupabase.from("webhook_logs").insert({
      source: "midtrans",
      order_id: order.id,
      order_code: order.order_code,
      event_type: "amount_mismatch",
      status_code: 400,
      is_success: false,
      payload: payload as unknown as Json,
      error_message: `Expected ${order.total_amount}, received ${payload.gross_amount}`,
    });

    return NextResponse.json({ error: "Gross amount mismatch." }, { status: 400 });
  }

  // 3. Map Midtrans status and execute atomic idempotent RPC
  const targetStatus = mapMidtransStatus(
    payload.transaction_status,
    payload.fraud_status
  );

  const paidAt = payload.settlement_time
    ? new Date(`${payload.settlement_time.replace(" ", "T")}+07:00`).toISOString()
    : new Date().toISOString();

  const { data: rpcRaw, error: rpcError } = await adminSupabase.rpc(
    "process_order_payment_status",
    {
      p_order_code: order.order_code,
      p_target_status: targetStatus,
      p_transaction_id: payload.transaction_id ?? null,
      p_payment_type: payload.payment_type ?? null,
      p_fraud_status: payload.fraud_status ?? null,
      p_paid_at: paidAt,
    }
  );

  if (rpcError) {
    await adminSupabase.from("webhook_logs").insert({
      source: "midtrans",
      order_id: order.id,
      order_code: order.order_code,
      event_type: `rpc_error:${targetStatus}`,
      status_code: 500,
      is_success: false,
      payload: payload as unknown as Json,
      error_message: rpcError.message,
    });

    return NextResponse.json({ error: rpcError.message }, { status: 500 });
  }

  const rpcResult = (rpcRaw ?? {}) as unknown as ProcessOrderRpcResult;

  await adminSupabase.from("webhook_logs").insert({
    source: "midtrans",
    order_id: order.id,
    order_code: order.order_code,
    event_type: `${payload.transaction_status}->${targetStatus}`,
    status_code: 200,
    is_success: true,
    payload: payload as unknown as Json,
    error_message: rpcResult.stock_conflict
      ? "Pembayaran masuk namun kuota event tidak mencukupi (flagged stock_conflict)."
      : null,
  });

  // 4. Trigger n8n automation ONLY when order freshly transitions to PAID
  let n8nStatus: string | null = null;
  if (targetStatus === "PAID" && rpcResult.transitioned) {
    const { data: enrichedOrder } = await adminSupabase
      .from("orders")
      .select(
        "*, event:events(id, slug, title, venue, city, event_date, banner_url, category, organizer_name)"
      )
      .eq("id", order.id)
      .maybeSingle();

    if (enrichedOrder) {
      const n8nResult = await dispatchOrderNotification(
        enrichedOrder as unknown as OrderWithEvent,
        "midtrans_webhook"
      );
      n8nStatus = n8nResult.status;
    }
  }

  return NextResponse.json({
    received: true,
    order_code: order.order_code,
    payment_status: rpcResult.payment_status ?? targetStatus,
    transitioned: Boolean(rpcResult.transitioned),
    stock_conflict: Boolean(rpcResult.stock_conflict),
    n8n_status: n8nStatus,
  });
}
