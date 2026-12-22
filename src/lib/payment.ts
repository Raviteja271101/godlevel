import type { GatewayOrder, GatewayPayment } from "./cashfree";
import type { Store } from "./registrations";

/** What the settlement step needs from Cashfree (so tests can stand in for it). */
export type Gateway = {
  getOrder(orderId: string): Promise<GatewayOrder>;
  getPayments(orderId: string): Promise<GatewayPayment[]>;
};

export type Outcome =
  /** Paid, and the registration is now saved as paid. */
  | { status: "paid" }
  /** Not paid yet (still open, or the bank has not confirmed). */
  | { status: "pending" }
  /** An attempt failed, or the order expired. Nothing was saved as paid. */
  | { status: "failed" }
  /** Cashfree says paid, but not for the amount we asked. Needs a human. */
  | { status: "mismatch" }
  /** We have no registration with that order id. */
  | { status: "unknown" };

const ENDED = new Set(["EXPIRED", "TERMINATED", "TERMINATION_REQUESTED"]);
const FAILED_ATTEMPT = new Set(["FAILED", "USER_DROPPED", "CANCELLED", "VOID"]);

/**
 * Works out where an order stands by asking Cashfree directly — never by
 * believing the browser or the webhook body — and records it.
 *
 * The return page and the webhook both call this. It is safe to run any number
 * of times for the same order: once an order is paid, it stays paid and nothing
 * else is written.
 */
export function createSettler(store: Store, gateway: Gateway) {
  return async function settle(orderId: string): Promise<Outcome> {
    const reg = await store.byOrderId(orderId);
    if (!reg) return { status: "unknown" };
    if (reg.status === "paid") return { status: "paid" };

    const order = await gateway.getOrder(orderId);

    if (order.status === "PAID") {
      const sameAmount = Math.abs(order.amount - reg.amount) < 0.005;
      if (order.currency !== reg.currency || !sameAmount) {
        console.error(`[levels] amount mismatch on ${orderId}: asked ${reg.amount} ${reg.currency}, gateway ${order.amount} ${order.currency}`);
        return { status: "mismatch" };
      }
      const payments = await gateway.getPayments(orderId).catch(() => [] as GatewayPayment[]);
      await store.markPaid(orderId, payments.find((p) => p.status === "SUCCESS")?.id ?? null);
      return { status: "paid" };
    }

    if (ENDED.has(order.status)) {
      await store.markFailed(orderId);
      return { status: "failed" };
    }

    /* Still open. If every attempt so far has failed, say so, so the person
       can try again; but leave the order open, since it can still be paid. */
    const payments = await gateway.getPayments(orderId).catch(() => [] as GatewayPayment[]);
    const stillPending = payments.some((p) => p.status === "PENDING");
    const anyFailed = payments.some((p) => FAILED_ATTEMPT.has(p.status));
    return { status: anyFailed && !stillPending ? "failed" : "pending" };
  };
}
