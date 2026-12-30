import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "@/components/admin/login-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Login Admin CMS",
};

export default async function AdminLoginPage() {
  const configured = isSupabaseConfigured();
  if (configured) {
    const admin = await getCurrentAdmin();
    if (admin) {
      redirect("/admin/dashboard");
    }
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
          Memuat halaman login...
        </div>
      }
    >
      <LoginForm supabaseConfigured={configured} />
    </Suspense>
  );
}
