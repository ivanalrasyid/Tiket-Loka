import type {
  Json,
  N8nDeliveryStatus,
  N8nOrderPaidPayload,
  OrderWithEvent,
} from "@/types/database";
import { getPublicEnv, isN8nConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export interface N8nTriggerResult {
  status: N8nDeliveryStatus;
  httpStatus: number | null;
  message: string;
}

export function buildOrderPaidPayload(
  order: OrderWithEvent,
  triggerSource: N8nOrderPaidPayload["trigger_source"]
): N8nOrderPaidPayload {
  const { appUrl } = getPublicEnv();
  const eventDetail = order.event;

  return {
    event: order.payment_status === "PAID" ? "order.paid" : "order.status_updated",
    trigger_source: triggerSource,
    triggered_at: new Date().toISOString(),
    order: {
      id: order.id,
      order_code: order.order_code,
      payment_status: order.payment_status,
      payment_type: order.payment_type,
      midtrans_transaction_id: order.midtrans_transaction_id,
      quantity: order.quantity,
      unit_price: order.unit_price,
      total_amount: order.total_amount,
      ticket_codes: order.ticket_codes ?? [],
      stock_conflict: order.stock_conflict,
      paid_at: order.paid_at,
      created_at: order.created_at,
    },
    customer: {
      name: order.customer_name,
      email: order.customer_email,
      phone: order.customer_phone,
    },
    event_detail: {
      id: eventDetail?.id ?? order.event_id,
      slug: eventDetail?.slug ?? "",
      title: eventDetail?.title ?? "Event TiketLoka",
      category: eventDetail?.category ?? "-",
      venue: eventDetail?.venue ?? "-",
      city: eventDetail?.city ?? "-",
      event_date: eventDetail?.event_date ?? order.created_at,
      organizer_name: eventDetail?.organizer_name ?? "TiketLoka Partner",
    },
    links: {
      order_check_url: `${appUrl}/orders?code=${encodeURIComponent(
        order.order_code
      )}&email=${encodeURIComponent(order.customer_email)}`,
      event_url: eventDetail?.slug
        ? `${appUrl}/events/${encodeURIComponent(eventDetail.slug)}`
        : `${appUrl}/events`,
    },
  };
}

export async function triggerN8nWebhook(
  payload: N8nOrderPaidPayload
): Promise<N8nTriggerResult> {
  if (!isN8nConfigured()) {
    return {
      status: "skipped",
      httpStatus: null,
      message: "N8N_WEBHOOK_URL belum dikonfigurasi pada .env.local.",
    };
  }

  const webhookUrl = process.env.N8N_WEBHOOK_URL!;
  const secret = process.env.N8N_WEBHOOK_SECRET;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  if (secret && secret !== "replace-with-a-random-shared-secret") {
    headers["x-tiketloka-webhook-secret"] = secret;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      return {
        status: "failed",
        httpStatus: response.status,
        message: `n8n merespons HTTP ${response.status}${text ? `: ${text.slice(0, 180)}` : ""}`,
      };
    }

    return {
      status: "sent",
      httpStatus: response.status,
      message: "Notifikasi berhasil dikirim ke n8n webhook.",
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menghubungi n8n webhook.";
    return {
      status: "failed",
      httpStatus: null,
      message,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function dispatchOrderNotification(
  order: OrderWithEvent,
  triggerSource: N8nOrderPaidPayload["trigger_source"]
): Promise<N8nTriggerResult> {
  const payload = buildOrderPaidPayload(order, triggerSource);
  const result = await triggerN8nWebhook(payload);

  const adminSupabase = createAdminClient();
  const nowIso = new Date().toISOString();

  await adminSupabase
    .from("orders")
    .update({
      n8n_last_status: result.status,
      n8n_attempts: (order.n8n_attempts ?? 0) + 1,
      n8n_last_error: result.status === "sent" ? null : result.message,
      n8n_notified_at: result.status === "sent" ? nowIso : order.n8n_notified_at,
    })
    .eq("id", order.id);

  await adminSupabase.from("webhook_logs").insert({
    source: "n8n",
    order_id: order.id,
    order_code: order.order_code,
    event_type: payload.event,
    status_code: result.httpStatus,
    is_success: result.status === "sent",
    payload: payload as unknown as Json,
    error_message: result.status === "sent" ? null : result.message,
  });

  return result;
}
