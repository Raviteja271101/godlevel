import { randomBytes } from "node:crypto";
import { cashfreeConfig, getOrder, getPayments } from "./cashfree";
import { dbConfigured, store } from "./db";
import { createSettler, type Outcome } from "./payment";

/**
 * True once both the database and the payment gateway have keys in the
 * environment. Until then the Levels flow runs as a labelled preview.
 */
export const paymentsLive = () => Boolean(cashfreeConfig()) && dbConfigured();

/** Order ids look like GLMJ4K2X9A1B2C3D4E5F — letters and digits only. */
export const ORDER_ID = /^GL[A-Z0-9]{8,40}$/;

export const newOrderId = () => `GL${Date.now().toString(36).toUpperCase()}${randomBytes(5).toString("hex").toUpperCase()}`;

/** The site's own address, for the links Cashfree sends people (and calls) back to. */
export const siteBase = (request: Request) => (process.env.SITE_URL ?? new URL(request.url).origin).replace(/\/+$/, "");

/** Asks Cashfree where an order stands and records it. See createSettler. */
export async function settleOrder(orderId: string): Promise<Outcome> {
  const cfg = cashfreeConfig();
  if (!cfg) throw new Error("Cashfree is not configured");
  return createSettler(store, {
    getOrder: (id) => getOrder(cfg, id),
    getPayments: (id) => getPayments(cfg, id),
  })(orderId);
}
