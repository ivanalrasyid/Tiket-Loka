"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Image as ImageIcon,
  ShoppingBag,
  LogOut,
  ExternalLink,
  Ticket,
  Menu,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const ADMIN_NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/events", label: "Kelola Event", icon: CalendarDays },
  { href: "/admin/banners", label: "Hero Banner", icon: ImageIcon },
  { href: "/admin/orders", label: "Pesanan & n8n", icon: ShoppingBag },
];

export function Sidebar({
  adminName,
  adminEmail,
  adminRole,
}: {
  adminName: string;
  adminEmail: string;
  adminRole: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const navContent = (
    <div className="flex flex-col h-full bg-slate-950 text-slate-200">
      <div className="px-6 py-5 border-b border-slate-800/80 flex items-center justify-between">
        <Link href="/admin/dashboard" className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-brand-500 text-white flex items-center justify-center shadow-sm">
            <Ticket className="w-5 h-5 -rotate-12" />
          </span>
          <div>
            <p className="text-base font-extrabold text-white tracking-tight leading-none">
              Tiket<span className="text-brand-400">Loka</span>
            </p>
            <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mt-1">
              CMS Admin Panel
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
          aria-label="Tutup navigasi"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1.5" aria-label="Menu admin">
        <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Menu Utama
        </p>
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                active
                  ? "bg-brand-500 text-white shadow-sm shadow-brand-500/30"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-6">
          <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Pintasan
          </p>
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition-colors"
          >
            <span>Lihat Website Publik</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
          </Link>
        </div>
      </nav>

      <div className="p-4 border-t border-slate-800/80 space-y-3">
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
          <p className="text-xs font-bold text-white truncate">{adminName}</p>
          <p className="text-[11px] text-slate-400 truncate">{adminEmail}</p>
          <span className="inline-block mt-1.5 px-2 py-0.5 rounded bg-indigoBrand-600/30 text-indigo-300 text-[10px] font-mono uppercase">
            {adminRole}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={signingOut}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-800 text-slate-300 hover:bg-red-500/10 hover:text-red-300 hover:border-red-500/30 text-xs font-semibold transition-colors disabled:opacity-60"
        >
          <LogOut className="w-3.5 h-3.5" />
          {signingOut ? "Keluar..." : "Keluar Akun"}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="lg:hidden sticky top-0 z-40 h-14 bg-slate-950 text-white px-4 flex items-center justify-between border-b border-slate-800">
        <Link href="/admin/dashboard" className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
            <Ticket className="w-4 h-4 -rotate-12" />
          </span>
          <span className="font-extrabold tracking-tight">
            Tiket<span className="text-brand-400">Loka</span>{" "}
            <span className="text-xs font-mono font-normal text-slate-400">CMS</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Buka navigasi admin"
          className="p-2 rounded-lg text-slate-300 hover:bg-slate-800"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl">{navContent}</div>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 border-r border-slate-800">
        {navContent}
      </aside>
    </>
  );
}
