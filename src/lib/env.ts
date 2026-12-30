export function getPublicEnv() {
  return {
    appUrl: (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    storageBucket: process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET ?? "tiketloka-media",
    midtransClientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? "",
    midtransIsProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",
  };
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  return Boolean(
    url &&
      anon &&
      !url.includes("YOUR_PROJECT_REF") &&
      !anon.includes("YOUR_SUPABASE_ANON_KEY")
  );
}

export function isSupabaseAdminConfigured(): boolean {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return Boolean(
    isSupabaseConfigured() &&
      serviceKey &&
      !serviceKey.includes("YOUR_SUPABASE_SERVICE_ROLE_KEY")
  );
}

export function isMidtransConfigured(): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY ?? "";
  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? "";
  return Boolean(
    serverKey &&
      clientKey &&
      !serverKey.includes("YOUR_SERVER_KEY") &&
      !clientKey.includes("YOUR_CLIENT_KEY")
  );
}

export function isN8nConfigured(): boolean {
  const webhookUrl = process.env.N8N_WEBHOOK_URL ?? "";
  return Boolean(
    webhookUrl &&
      !webhookUrl.includes("your-n8n-instance.example.com")
  );
}

export function getMidtransSnapScriptUrl(): string {
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return isProd
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";
}
