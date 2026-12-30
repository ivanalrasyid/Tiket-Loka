import { NextResponse } from "next/server";
import {
  isMidtransConfigured,
  isN8nConfigured,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "TiketLoka",
    integrations: {
      supabase: isSupabaseConfigured(),
      supabase_service_role: isSupabaseAdminConfigured(),
      midtrans: isMidtransConfigured(),
      n8n: isN8nConfigured(),
    },
    timestamp: new Date().toISOString(),
  });
}
