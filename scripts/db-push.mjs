/**
 * Applies the schema to whichever Turso database the environment points at.
 * Safe to run repeatedly — every statement is IF NOT EXISTS.
 *
 *   node --env-file=.env.local scripts/db-push.mjs
 */
import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL ?? process.env.TURSO_CONNECTION_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  console.error(
    "TURSO_DATABASE_URL is not set. Pull it from Vercel with\n" +
      "  vercel env pull .env.local\n" +
      "then re-run this with --env-file=.env.local",
  );
  process.exit(1);
}

/* The statements live beside the runtime code, so the two cannot drift. */
const { SCHEMA } = await import("../src/lib/schema.mjs");

const client = createClient({ url, authToken: authToken || undefined });
for (const sql of SCHEMA) {
  await client.execute(sql);
  console.log("✓", sql.trim().split("\n")[0]);
}
console.log("Schema applied to", url.replace(/\?.*$/, ""));
