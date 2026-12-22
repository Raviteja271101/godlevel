/** @cashfreepayments/cashfree-js ships no types; this covers what the site uses. */
declare module "@cashfreepayments/cashfree-js" {
  export type CashfreeCheckoutOptions = {
    paymentSessionId: string;
    /** "_self" navigates this tab to Cashfree's checkout, then back to the order's return_url. */
    redirectTarget?: "_self" | "_blank" | "_top" | "_modal";
  };

  export type CashfreeCheckoutResult = {
    error?: { message?: string };
  };

  export type Cashfree = {
    checkout(options: CashfreeCheckoutOptions): Promise<CashfreeCheckoutResult | undefined>;
  };

  /** Resolves to null when called on the server. */
  export function load(options: { mode: "sandbox" | "production" }): Promise<Cashfree | null>;
}
