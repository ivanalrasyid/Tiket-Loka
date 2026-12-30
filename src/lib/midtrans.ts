import crypto from "crypto";
import type { PaymentStatus } from "@/types/database";
import { getPublicEnv } from "@/lib/env";

interface MidtransSnapRequest {
  orderCode: string;
  grossAmount: number;
  eventId: string;
  eventTitle: string;
  unitPrice: number;
  quantity: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}

export interface MidtransSnapResult {
  token: string;
  redirect_url: string;
}

function getMidtransServerKey(): string {
  const serverKey = process.env.MIDTRANS_SERVER_KEY ?? "";
  if (!serverKey || serverKey.includes("YOUR_SERVER_KEY")) {
    throw new Error("MIDTRANS_SERVER_KEY belum dikonfigurasi pada .env.local.");
  }
  return serverKey;
}

function getSnapApiBaseUrl(): string {
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
}

function splitCustomerName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  const firstName = parts[0] ?? "Pembeli";
  const lastName = parts.slice(1).join(" ");
  return { firstName, lastName };
}

export async function createSnapTransaction(
  input: MidtransSnapRequest
): Promise<MidtransSnapResult> {
  const serverKey = getMidtransServerKey();
  const { appUrl } = getPublicEnv();
  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");
  const { firstName, lastName } = splitCustomerName(input.customerName);

  const payload = {
    transaction_details: {
      order_id: input.orderCode,
      gross_amount: input.grossAmount,
    },
    item_details: [
      {
        id: input.eventId.slice(0, 48),
        price: input.unitPrice,
        quantity: input.quantity,
        name: input.eventTitle.slice(0, 50),
      },
    ],
    customer_details: {
      first_name: firstName,
      last_name: lastName,
      email: input.customerEmail,
      phone: input.customerPhone,
    },
    expiry: {
      unit: "minutes",
      duration: 60,
    },
    callbacks: {
      finish: `${appUrl}/orders?code=${encodeURIComponent(
        input.orderCode
      )}&email=${encodeURIComponent(input.customerEmail)}`,
    },
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(getSnapApiBaseUrl(), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: "no-store",
    });

    const data = (await response.json()) as {
      token?: string;
      redirect_url?: string;
      error_messages?: string[];
    };

    if (!response.ok || !data.token || !data.redirect_url) {
      const reason = data.error_messages?.join(", ") || `HTTP ${response.status}`;
      throw new Error(`Midtrans Snap gagal membuat transaksi: ${reason}`);
    }

    return {
      token: data.token,
      redirect_url: data.redirect_url,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function verifySignatureKey(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  // Midtrans multi-key accounts use a dedicated Signature Secret Key for webhook SHA-512;
  // fallback to MIDTRANS_SERVER_KEY for legacy single-key Sandbox/Production accounts.
  const dedicatedSecret = process.env.MIDTRANS_SIGNATURE_SECRET_KEY ?? "";
  const serverKey = process.env.MIDTRANS_SERVER_KEY ?? "";
  const signingKey =
    dedicatedSecret && !dedicatedSecret.includes("YOUR_SIGNATURE_SECRET_KEY")
      ? dedicatedSecret
      : serverKey;

  if (!signingKey || signingKey.includes("YOUR_SERVER_KEY")) {
    return false;
  }

  const raw = `${params.orderId}${params.statusCode}${params.grossAmount}${signingKey}`;
  const expectedHex = crypto.createHash("sha512").update(raw).digest("hex");

  const expectedBuf = Buffer.from(expectedHex.toLowerCase(), "utf8");
  const receivedBuf = Buffer.from(params.signatureKey.trim().toLowerCase(), "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export function mapMidtransStatus(
  transactionStatus: string,
  fraudStatus?: string
): PaymentStatus {
  const status = transactionStatus.toLowerCase();
  const fraud = (fraudStatus ?? "").toLowerCase();

  switch (status) {
    case "settlement":
      return "PAID";
    case "capture":
      if (fraud === "challenge") return "PENDING";
      if (fraud === "deny") return "FAILED";
      return "PAID";
    case "pending":
      return "PENDING";
    case "expire":
      return "EXPIRED";
    case "cancel":
      return "CANCELLED";
    case "deny":
      return "FAILED";
    case "refund":
    case "partial_refund":
      return "REFUNDED";
    default:
      return "PENDING";
  }
}
