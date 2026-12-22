import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Cashfree Payment Gateway, server side. Endpoints, headers, field names and
 * the webhook signature scheme follow Cashfree's official Node SDK
 * (`cashfree-pg`); plain fetch is used so the site carries no extra package.
 *
 * Server-only: the secret key must never reach the browser.
 */
export type CashfreeMode = "sandbox" | "production";

/** The API version Cashfree's own SDK pins. */
const API_VERSION = "2026-01-01";

export type CashfreeConfig = {
  appId: string;
  secret: string;
  mode: CashfreeMode;
  baseUrl: string;
};

/** The gateway settings from the environment, or null while they are missing. */
export function cashfreeConfig(): CashfreeConfig | null {
  const appId = process.env.CASHFREE_APP_ID;
  const secret = process.env.CASHFREE_SECRET_KEY;
  if (!appId || !secret) return null;
  const mode: CashfreeMode = process.env.CASHFREE_ENV === "production" ? "production" : "sandbox";
  return {
    appId,
    secret,
    mode,
    /* CASHFREE_API_BASE exists only so tests can point at a local stand-in. */
    baseUrl:
      process.env.CASHFREE_API_BASE ??
      (mode === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg"),
  };
}

/** A failed call to Cashfree. The message never contains the keys. */
export class CashfreeError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "CashfreeError";
  }
}

async function call<T>(cfg: CashfreeConfig, method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${cfg.baseUrl}${path}`, {
      method,
      headers: {
        "x-client-id": cfg.appId,
        "x-client-secret": cfg.secret,
        "x-api-version": API_VERSION,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch (err) {
    throw new CashfreeError(err instanceof Error ? `Could not reach Cashfree: ${err.message}` : "Could not reach Cashfree");
  }

  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* Not JSON; handled below. */
  }

  if (!res.ok) {
    const detail =
      json && typeof json === "object" && "message" in json ? String((json as { message: unknown }).message) : `HTTP ${res.status}`;
    throw new CashfreeError(`Cashfree said: ${detail}`, res.status);
  }
  return json as T;
}

/** Cashfree customer ids are limited to letters, digits, _ and -. Hashing the email gives a stable one that reveals nothing. */
const customerIdFor = (email: string) => `gl_${createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 24)}`;

export type NewOrder = {
  orderId: string;
  /** Rupees. */
  amount: number;
  customer: { name: string; email: string; phone: string };
  returnUrl: string;
  /** Cashfree only accepts https here, so leave it out when running on http. */
  notifyUrl?: string;
};

/** Opens a payment for the order and returns the session the browser pays through. */
export async function createOrder(cfg: CashfreeConfig, o: NewOrder): Promise<{ cfOrderId: string; paymentSessionId: string }> {
  const out = await call<{ cf_order_id?: string | number; payment_session_id?: string }>(cfg, "POST", "/orders", {
    order_id: o.orderId,
    order_amount: o.amount,
    order_currency: "INR",
    customer_details: {
      customer_id: customerIdFor(o.customer.email),
      customer_name: o.customer.name,
      customer_email: o.customer.email,
      customer_phone: o.customer.phone,
    },
    order_meta: {
      return_url: o.returnUrl,
      ...(o.notifyUrl ? { notify_url: o.notifyUrl } : {}),
    },
  });
  if (!out?.payment_session_id) throw new CashfreeError("Cashfree did not return a payment session");
  return { cfOrderId: String(out.cf_order_id ?? ""), paymentSessionId: out.payment_session_id };
}

export type GatewayOrder = {
  /** ACTIVE, PAID, EXPIRED, TERMINATED… as Cashfree reports it. */
  status: string;
  amount: number;
  currency: string;
};

export async function getOrder(cfg: CashfreeConfig, orderId: string): Promise<GatewayOrder> {
  const out = await call<{ order_status?: string; order_amount?: number | string; order_currency?: string }>(
    cfg,
    "GET",
    `/orders/${encodeURIComponent(orderId)}`,
  );
  return {
    status: String(out?.order_status ?? ""),
    amount: Number(out?.order_amount),
    currency: String(out?.order_currency ?? ""),
  };
}

export type GatewayPayment = {
  id: string;
  /** SUCCESS, FAILED, USER_DROPPED, PENDING, … */
  status: string;
};

export async function getPayments(cfg: CashfreeConfig, orderId: string): Promise<GatewayPayment[]> {
  const out = await call<{ cf_payment_id?: string | number; payment_status?: string }[]>(
    cfg,
    "GET",
    `/orders/${encodeURIComponent(orderId)}/payments`,
  );
  return (Array.isArray(out) ? out : []).map((p) => ({
    id: String(p.cf_payment_id ?? ""),
    status: String(p.payment_status ?? ""),
  }));
}

/**
 * Checks that a webhook really came from Cashfree: its signature is the
 * base64 HMAC-SHA256, keyed with your secret, of the timestamp header followed
 * by the raw request body.
 */
export function verifyWebhook(cfg: CashfreeConfig, rawBody: string, signature: string, timestamp: string): boolean {
  const expected = createHmac("sha256", cfg.secret).update(timestamp + rawBody).digest("base64");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
