"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, Ticket, ArrowLeft, ShieldCheck, QrCode, Sparkles } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { adminLoginSchema, type AdminLoginInput } from "@/lib/validation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ToastBanner } from "@/components/ui/toast-banner";

export function LoginForm({ supabaseConfigured }: { supabaseConfigured: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin/dashboard";
  const reason = searchParams.get("reason");

  const [authError, setAuthError] = useState<string | null>(
    reason === "unauthorized"
      ? "Akun ini login di Supabase Auth, tetapi belum terdaftar pada tabel public.admin_profiles. Jalankan SQL promosi admin di supabase/schema.sql."
      : null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: AdminLoginInput) => {
    setAuthError(null);
    if (!supabaseConfigured) {
      setAuthError(
        "Supabase belum dikonfigurasi pada .env.local. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY terlebih dahulu."
      );
      return;
    }

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        setAuthError(
          error.message === "Invalid login credentials"
            ? "Email atau password salah. Pastikan akun sudah dibuat di Supabase Authentication."
            : error.message
        );
        return;
      }

      const safeNext = nextPath.startsWith("/admin") ? nextPath : "/admin/dashboard";
      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Gagal melakukan autentikasi."
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-12 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-brand-500/20 blur-3xl animate-drift-glow" />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-indigoBrand-600/25 blur-3xl animate-drift-glow"
        style={{ animationDelay: "-4s" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.85) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
      />

      {/* Subtle side motifs on wide desktops */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none hidden xl:flex flex-col items-start gap-2 absolute left-16 top-1/3 -rotate-6 rounded-2xl bg-white/[0.04] border border-white/10 backdrop-blur-sm px-4 py-3 text-slate-300 animate-float-slow"
      >
        <div className="flex items-center gap-2 text-xs font-bold text-white">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          RLS Aktif
        </div>
        <p className="text-[10px] text-slate-400">PostgreSQL Policy Guard</p>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none select-none hidden xl:flex flex-col items-start gap-2 absolute right-16 bottom-1/3 rotate-6 rounded-2xl bg-white/[0.04] border border-white/10 backdrop-blur-sm px-4 py-3 text-slate-300 animate-float-reverse"
      >
        <div className="flex items-center gap-2 text-xs font-bold text-white">
          <QrCode className="w-4 h-4 text-brand-400" />
          E-Ticket & n8n
        </div>
        <p className="text-[10px] text-slate-400 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-400" />
          Real-time Order Control
        </p>
      </div>

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="w-11 h-11 rounded-2xl bg-brand-500 text-white flex items-center justify-center shadow-lg shadow-brand-500/30">
              <Ticket className="w-6 h-6 -rotate-12" />
            </span>
            <span className="text-2xl font-extrabold text-white tracking-tight">
              Tiket<span className="text-brand-400">Loka</span>
            </span>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white">Masuk ke CMS Admin Panel</h1>
            <p className="text-xs text-slate-400 mt-1">
              Terproteksi Supabase Auth & Row Level Security
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-7 shadow-modal border border-slate-200 space-y-5">
          {!supabaseConfigured && (
            <ToastBanner
              tone="warning"
              message="Env Supabase belum diisi di .env.local. Login akan aktif setelah URL & anon key ditambahkan."
            />
          )}

          {authError && (
            <ToastBanner
              tone="error"
              message={authError}
              onDismiss={() => setAuthError(null)}
            />
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              type="email"
              label="Email Admin"
              placeholder="admin@tiketloka.id"
              required
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              type="password"
              label="Password"
              placeholder="••••••••"
              required
              error={errors.password?.message}
              {...register("password")}
            />
            <Button
              type="submit"
              size="lg"
              isLoading={isSubmitting}
              className="w-full"
              leftIcon={<Lock className="w-4 h-4" />}
            >
              Masuk Dashboard Admin
            </Button>
          </form>

          <p className="text-[11px] text-slate-500 leading-relaxed text-center pt-2 border-t border-slate-100">
            Buat user admin di <strong className="text-slate-700">Supabase Auth → Users</strong>, lalu daftarkan ke tabel{" "}
            <code className="font-mono text-slate-700">public.admin_profiles</code> sesuai panduan di{" "}
            <code className="font-mono text-slate-700">README.md</code>.
          </p>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Beranda TiketLoka
          </Link>
        </div>
      </div>
    </div>
  );
}
