import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { AdminProfileRow } from "@/types/database";

export interface AuthenticatedAdmin {
  user: User;
  profile: AdminProfileRow;
}

export async function getCurrentAdmin(): Promise<AuthenticatedAdmin | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return null;
  }

  return { user, profile };
}

export async function requireAdminApi(): Promise<
  | { admin: AuthenticatedAdmin; errorResponse: null }
  | { admin: null; errorResponse: NextResponse }
> {
  if (!isSupabaseConfigured()) {
    return {
      admin: null,
      errorResponse: NextResponse.json(
        { error: "Konfigurasi Supabase belum lengkap di server (.env.local)." },
        { status: 503 }
      ),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      admin: null,
      errorResponse: NextResponse.json(
        { error: "Silakan login terlebih dahulu sebagai admin." },
        { status: 401 }
      ),
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return {
      admin: null,
      errorResponse: NextResponse.json(
        { error: "Akun Anda tidak terdaftar sebagai admin TiketLoka." },
        { status: 403 }
      ),
    };
  }

  return { admin: { user, profile }, errorResponse: null };
}
