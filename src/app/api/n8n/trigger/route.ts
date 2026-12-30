import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { n8nTriggerSchema } from "@/lib/validation";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { dispatchOrderNotification } from "@/lib/n8n";
import type { OrderWithEvent } from "@/types/database";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi pada server." },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = n8nTriggerSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "ID pesanan tidak valid." },
      { status: 400 }
    );
  }

  const adminSupabase = createAdminClient();
  const { data: order, error } = await adminSupabase
    .from("orders")
    .select(
      "*, event:events(id, slug, title, venue, city, event_date, banner_url, category, organizer_name)"
    )
    .eq("id", parsed.data.order_id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!order) {
    return NextResponse.json(
      { error: "Pesanan tidak ditemukan." },
      { status: 404 }
    );
  }

  const result = await dispatchOrderNotification(
    order as unknown as OrderWithEvent,
    "admin_manual_resend"
  );

  const statusCode =
    result.status === "sent" ? 200 : result.status === "skipped" ? 503 : 502;

  return NextResponse.json(
    {
      success: result.status === "sent",
      status: result.status,
      http_status: result.httpStatus,
      message: result.message,
    },
    { status: statusCode }
  );
}
