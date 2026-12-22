/**
 * Creates the tables in the database named by DATABASE_URL.
 *
 *   npm run db:setup
 *
 * Safe to run repeatedly. Reads .env.local through Node's --env-file flag (see
 * the npm script), so the connection string never appears on a command line.
 */
import pg from "pg";
import { schema } from "./schema.mjs";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Put it in .env.local (see .env.example).");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 15000 });
try {
  await client.connect();
  for (const statement of schema) await client.query(statement);
  const { rows } = await client.query("select count(*)::int as n from registrations");
  console.log(`Database ready. registrations table has ${rows[0].n} row(s).`);
} catch (err) {
  console.error("Database setup failed:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
