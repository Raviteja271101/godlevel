import { cashfreeConfig, verifyWebhook } from "@/lib/cashfree";
import { ORDER_ID, settleOrder } from "@/lib/levels-payments";

/**
 * Cashfree calls this when a payment succeeds or fails, even if the person
 * closed the tab before returning to the site. Set it in the Cashfree
 * dashboard (Developers → Webhooks) to https://YOUR-SITE/api/levels/webhook.
 *
 * It is a second way to learn the outcome, not a source of truth: after the
 * signature checks out, the order is re-fetched from Cashfree and settled
 * exactly as the return page does, so a replayed or doctored body changes
 * nothing. Cashfree retries anything but a 200, so real failures answer 500.
 */
export async function POST(request: Request) {
  const cf = cashfreeConfig();
  if (!cf) return Response.json({ error: "Not configured." }, { status: 503 });

  /* The signature covers the exact bytes sent, so read the body as text. */
  const raw = await request.text();
  const signature = request.headers.get("x-webhook-signature");
  const timestamp = request.headers.get("x-webhook-timestamp");
  if (!signature || !timestamp || !verifyWebhook(cf, raw, signature, timestamp)) {
    return Response.json({ error: "Bad signature." }, { status: 401 });
  }

  let orderId: unknown;
  try {
    orderId = (JSON.parse(raw) as { data?: { order?: { order_id?: unknown } } }).data?.order?.order_id;
  } catch {
    return Response.json({ ok: true });
  }
  /* Other events (and Cashfree's dashboard test) carry orders we never made. */
  if (typeof orderId !== "string" || !ORDER_ID.test(orderId)) {
    return Response.json({ ok: true });
  }

  try {
    await settleOrder(orderId);
    return Response.json({ ok: true });
  } catch (err) {
    console.error("[levels] webhook settle failed:", err instanceof Error ? err.message : err);
    return Response.json({ error: "Try again." }, { status: 500 });
  }
}
