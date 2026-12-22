import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { contact } from "@/data/site";
import { ORDER_ID, paymentsLive, settleOrder } from "@/lib/levels-payments";

export const metadata: Metadata = {
  title: "Payment",
  robots: { index: false, follow: false },
};

type View = "paid" | "pending" | "failed" | "unconfirmed";

const COPY: Record<View, { title: string; intro: string }> = {
  paid: {
    title: "You are registered.",
    intro: "Your payment went through and your registration is saved. Thank you.",
  },
  pending: {
    title: "Almost there.",
    intro: "Your bank has not confirmed the payment yet. This usually takes a minute. Check again shortly.",
  },
  failed: {
    title: "The payment did not go through.",
    intro: `You are not registered yet. You can try again from the Levels page. If money left your account, write to ${contact.email} with the order number below.`,
  },
  unconfirmed: {
    title: "We could not confirm this payment.",
    intro: `Please write to ${contact.email} with the order number below, and we will sort it out.`,
  },
};

/**
 * Where Cashfree sends people after they pay (or give up). It does not trust
 * the address it was opened with: it asks Cashfree for the order's real state,
 * records it, and shows that. Opening it twice is harmless.
 */
export default async function PaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const raw = (await searchParams).order_id;
  const orderId = typeof raw === "string" && ORDER_ID.test(raw) ? raw : null;

  let view: View = "unconfirmed";
  if (orderId && paymentsLive()) {
    try {
      const outcome = await settleOrder(orderId);
      if (outcome.status === "paid" || outcome.status === "pending" || outcome.status === "failed") {
        view = outcome.status;
      }
    } catch (err) {
      console.error("[levels] could not check the payment:", err instanceof Error ? err.message : err);
    }
  }

  const copy = COPY[view];
  return (
    <>
      <PageHeader eyebrow="Payment" title={copy.title} intro={copy.intro} />
      <section className="gutter pb-24">
        {orderId && (
          <p className="opacity-60">
            Order number <span className="tabular-nums">{orderId}</span>
          </p>
        )}
        <div className="mt-8 flex flex-wrap gap-8">
          {view === "pending" && orderId && (
            <Link href={`/levels/payment?order_id=${orderId}`} className="arrow-link">
              Check again
            </Link>
          )}
          <Link href="/levels" className="arrow-link">
            Back to Levels
          </Link>
        </div>
      </section>
    </>
  );
}
