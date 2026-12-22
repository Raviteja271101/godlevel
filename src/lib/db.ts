import { Pool } from "pg";
import { createStore, type Query } from "./registrations";

/**
 * The Neon (Postgres) connection. DATABASE_URL is the connection string from
 * the Neon dashboard — use the "pooled" one, which suits serverless hosting.
 * It is server-only: nothing here may be imported by a client component.
 */
export const dbConfigured = () => Boolean(process.env.DATABASE_URL);

/* One pool per server process. In development the module is re-evaluated on
   every edit, so the pool is parked on globalThis to avoid opening a new set
   of connections each time. */
const holder = globalThis as unknown as { __godlevelPool?: Pool };

function pool(): Pool {
  if (!holder.__godlevelPool) {
    holder.__godlevelPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      /* A serverless function runs one request at a time per instance, so a
         handful of connections is plenty and keeps Neon's limit safe. */
      max: 3,
      idleTimeoutMillis: 10_000,
      /* Neon wakes an idle database in a second or two; allow for it. */
      connectionTimeoutMillis: 15_000,
    });
  }
  return holder.__godlevelPool;
}

const query: Query = async (text, params) => (await pool().query(text, params as unknown[])).rows;

export const store = createStore(query);
