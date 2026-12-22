import { createOrder, cashfreeConfig } from "@/lib/cashfree";
import { registration } from "@/data/levels";
import { dbConfigured, store } from "@/lib/db";
import { newOrderId, siteBase } from "@/lib/levels-payments";
import { coerce, hasErrors, validateAll } from "@/lib/registration";

/**
 * Receives a registration from the Levels flow.
 *
 * With the database and Cashfree configured it saves the registration as
 * "pending", opens a Cashfree order for the fee, and hands the browser the
 * payment session to pay through. The registration only becomes "paid" when
 * Cashfree confirms it (see the payment return page and the webhook).
 *
 * Without keys it only validates, charges nothing and stores nothing, and says
 * `preview: true` so the page can tell the visitor.
 *
 * The amount always comes from the server's own fee, never from the request.
 * Nothing from the request is logged: it is all personal data.
 */
const MAX_BODY_BYTES = 10_000;

export async function POST(request: Request) {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) {
    return Response.json({ error: "Request too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const data = coerce(body);
  const errors = validateAll(data);
  if (hasErrors(errors)) {
    return Response.json({ errors }, { status: 422 });
  }

  const cf = cashfreeConfig();
  if (!cf || !dbConfigured()) {
    return Response.json({ ok: true, preview: true });
  }

  try {
    if (await store.hasPaidEmail(data.email)) {
      return Response.json(
        { errors: { email: "This email is already registered." } },
        { status: 409 },
      );
    }

    const orderId = newOrderId();
    await store.insertPending(data, orderId, registration.fee);

    const base = siteBase(request);
    try {
      const order = await createOrder(cf, {
        orderId,
        amount: registration.fee,
        customer: { name: data.name, email: data.email, phone: data.phone },
        returnUrl: `${base}/levels/payment?order_id=${orderId}`,
        notifyUrl: base.startsWith("https://") ? `${base}/api/levels/webhook` : undefined,
      });
      await store.attachGatewayOrder(orderId, order.cfOrderId);
      return Response.json({ ok: true, orderId, paymentSessionId: order.paymentSessionId, mode: cf.mode });
    } catch (err) {
      await store.markFailed(orderId).catch(() => {});
      console.error("[levels] could not open the payment:", err instanceof Error ? err.message : err);
      return Response.json({ error: "We could not start the payment. Please try again." }, { status: 502 });
    }
  } catch (err) {
    console.error("[levels] registration failed:", err instanceof Error ? err.message : err);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
