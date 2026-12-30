import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { OrdersManager } from "@/components/admin/orders-manager";
import type { OrderWithEvent } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Monitoring Pesanan & n8n — Admin",
};

export default async function AdminOrdersPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(
      "*, event:events(id, slug, title, venue, city, event_date, banner_url, category, organizer_name)"
    )
    .order("created_at", { ascending: false });

  return (
    <OrdersManager initialOrders={(data ?? []) as unknown as OrderWithEvent[]} />
  );
}
