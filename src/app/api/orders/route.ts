import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { OrderWithEvent, PaymentStatus } from "@/types/database";

const VALID_STATUSES: PaymentStatus[] = [
  "PENDING",
  "PAID",
  "FAILED",
  "EXPIRED",
  "CANCELLED",
  "REFUNDED",
];

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = request.nextUrl;
  const status = searchParams.get("status");
  const search = searchParams.get("search")?.trim();

  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select(
      "*, event:events(id, slug, title, venue, city, event_date, banner_url, category, organizer_name)"
    )
    .order("created_at", { ascending: false });

  if (status && VALID_STATUSES.includes(status as PaymentStatus)) {
    query = query.eq("payment_status", status as PaymentStatus);
  }

  if (search) {
    const safe = search.replace(/[,%]/g, " ");
    query = query.or(
      `order_code.ilike.%${safe}%,customer_name.ilike.%${safe}%,customer_email.ilike.%${safe}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data: (data ?? []) as unknown as OrderWithEvent[] });
}
