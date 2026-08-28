import { createClient, type Client } from "@libsql/client";

export { SCHEMA } from "./schema.mjs";

/**
 * The Turso connection.
 *
 * Only the dynamic half of the product touches a database at all — every
 * static code on this site is made and downloaded without a single request
 * leaving the tab. Nothing in the studio imports this file.
 *
 * The Vercel Turso integration injects TURSO_DATABASE_URL and
 * TURSO_AUTH_TOKEN; the fallback name is what the Turso CLI prints, so a
 * hand-rolled local set-up works without renaming anything.
 */

const url =
  process.env.TURSO_DATABASE_URL ?? process.env.TURSO_CONNECTION_URL ?? "";
const authToken = process.env.TURSO_AUTH_TOKEN ?? "";

let client: Client | null = null;

/** True when this deployment is configured to serve dynamic codes at all. */
export const dbConfigured = () => url.length > 0;

/**
 * One client per server instance. libsql pools its own connections, so
 * building a second one per request would only cost handshakes.
 */
export function db(): Client {
  if (!url) {
    throw new Error(
      "TURSO_DATABASE_URL is not set — dynamic QR codes are unavailable.",
    );
  }
  if (!client) {
    client = createClient({ url, authToken: authToken || undefined });
  }
  return client;
}
