/**
 * The database schema, in one place.
 *
 * Plain ESM rather than TypeScript so the migration script and the running
 * app can share the exact same statements — `node scripts/db-push.mjs` has no
 * build step to go through.
 *
 * It is deliberately not applied at request time: a redirect is the hottest
 * path in this app and it should be one indexed read, not a read queued
 * behind a pile of CREATE TABLE IF NOT EXISTS.
 */
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS links (
     id          TEXT PRIMARY KEY,
     code        TEXT NOT NULL UNIQUE,
     owner_id    TEXT NOT NULL,
     title       TEXT NOT NULL DEFAULT '',
     kind        TEXT NOT NULL DEFAULT 'url',
     target      TEXT NOT NULL,
     design      TEXT NOT NULL DEFAULT '{}',
     active      INTEGER NOT NULL DEFAULT 1,
     created_at  TEXT NOT NULL,
     updated_at  TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS links_owner ON links (owner_id, created_at DESC)`,

  /*
   * One row per scan. We keep what tells you whether a poster is working —
   * when, roughly where, and on what — and nothing that identifies a person:
   * no IP address, no cookie, no device id, no full user agent string.
   */
  `CREATE TABLE IF NOT EXISTS scans (
     id         INTEGER PRIMARY KEY AUTOINCREMENT,
     link_id    TEXT NOT NULL,
     scanned_at TEXT NOT NULL,
     country    TEXT,
     city       TEXT,
     platform   TEXT,
     referrer   TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS scans_link ON scans (link_id, scanned_at DESC)`,
];
