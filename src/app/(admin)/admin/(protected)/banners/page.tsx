import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { BannersManager } from "@/components/admin/banners-manager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hero Banner CMS — Admin",
};

export default async function AdminBannersPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("hero_banners")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  return <BannersManager initialBanners={data ?? []} />;
}
