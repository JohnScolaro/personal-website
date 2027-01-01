import { neon } from "@neondatabase/serverless";

/**
 * Returns a Neon HTTP query function with the same `{ rows, ... }` result shape
 * as the deprecated @vercel/postgres `sql` tag, so API responses stay identical.
 *
 * Created per request (cheap; no connection is opened until a query runs) so
 * builds don't fail when DB env vars aren't present locally.
 */
export function getSql() {
  const connectionString =
    process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL or POSTGRES_URL must be set");
  }

  return neon(connectionString, { fullResults: true });
}
