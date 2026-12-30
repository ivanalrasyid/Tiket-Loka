import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { NavigationLoader } from "@/components/ui/navigation-loader";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TiketLoka — Platform Event & Tiket Digital Modern",
    template: "%s | TiketLoka",
  },
  description:
    "Temukan konser, konferensi teknologi, workshop, dan festival terbaik di Indonesia. Pembayaran instan via Midtrans dengan E-Ticket QR otomatis ke email Anda.",
  keywords: ["tiket event", "konser", "seminar", "e-ticket", "midtrans", "tiketloka"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen font-sans antialiased text-slate-900 bg-surface-canvas">
        <Suspense fallback={null}>
          <NavigationLoader />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
