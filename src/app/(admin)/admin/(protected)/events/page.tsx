import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { EventsManager } from "@/components/admin/events-manager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kelola Event — Admin CMS",
};

export default async function AdminEventsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("*")
    .order("created_at", { ascending: false });

  return <EventsManager initialEvents={data ?? []} />;
}
