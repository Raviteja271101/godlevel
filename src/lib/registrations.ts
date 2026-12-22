import type { Registration } from "./registration";

/** Runs one SQL statement with $1, $2… parameters and returns its rows. */
export type Query = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

export type RegistrationStatus = "pending" | "paid" | "failed";

export type StoredRegistration = {
  orderId: string;
  status: RegistrationStatus;
  /** Rupees, as asked of the member. */
  amount: number;
  currency: string;
  email: string;
};

const toStored = (row: Record<string, unknown>): StoredRegistration => ({
  orderId: String(row.order_id),
  status: row.status as RegistrationStatus,
  /* pg returns numeric columns as strings. */
  amount: Number(row.amount),
  currency: String(row.currency),
  email: String(row.email),
});

/**
 * Everything the app does with the registrations table. The query function is
 * passed in, so production runs it on Neon and the tests on an in-process
 * Postgres, with the same SQL either way.
 */
export function createStore(query: Query) {
  return {
    /** Saves a registration that has not been paid for yet. */
    async insertPending(r: Registration, orderId: string, amount: number): Promise<void> {
      await query(
        `insert into registrations
           (order_id, name, email, phone, line1, line2, city, state, pin, discipline, show_on_board, amount)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [orderId, r.name, r.email, r.phone, r.line1, r.line2, r.city, r.state, r.pin, r.discipline, r.showOnBoard, amount],
      );
    },

    async byOrderId(orderId: string): Promise<StoredRegistration | null> {
      const rows = await query(
        `select order_id, status, amount, currency, email from registrations where order_id = $1`,
        [orderId],
      );
      return rows[0] ? toStored(rows[0]) : null;
    },

    /** Has someone with this email already paid? (Stops a double payment.) */
    async hasPaidEmail(email: string): Promise<boolean> {
      const rows = await query(
        `select 1 from registrations where lower(email) = lower($1) and status = 'paid' limit 1`,
        [email],
      );
      return rows.length > 0;
    },

    /** Records the gateway's ids against the order once it has been created. */
    async attachGatewayOrder(orderId: string, gatewayOrderId: string): Promise<void> {
      await query(`update registrations set cf_order_id = $2 where order_id = $1`, [orderId, gatewayOrderId]);
    },

    /** Marks an order paid. True only the first time, so repeats are harmless. */
    async markPaid(orderId: string, paymentId: string | null): Promise<boolean> {
      const rows = await query(
        `update registrations
            set status = 'paid', paid_at = now(), cf_payment_id = coalesce($2, cf_payment_id)
          where order_id = $1 and status <> 'paid'
          returning order_id`,
        [orderId, paymentId],
      );
      return rows.length > 0;
    },

    /** Marks a still-pending order failed (expired or cancelled). Never touches a paid one. */
    async markFailed(orderId: string): Promise<boolean> {
      const rows = await query(
        `update registrations set status = 'failed' where order_id = $1 and status = 'pending' returning order_id`,
        [orderId],
      );
      return rows.length > 0;
    },
  };
}

export type Store = ReturnType<typeof createStore>;
