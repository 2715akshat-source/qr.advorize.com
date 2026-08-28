import "server-only";
import { db } from "./db";

/**
 * Dynamic codes: the short link a printed code points at, and the scans that
 * came back through it.
 *
 * A dynamic code encodes {SITE}/r/<code> rather than the destination itself,
 * which is the whole trade: the destination can be changed after the code is
 * printed and the scans can be counted, but the code only works while this
 * service does. Everything else on the site stays static for exactly that
 * reason.
 */

export type Link = {
  id: string;
  code: string;
  ownerId: string;
  title: string;
  kind: string;
  target: string;
  design: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  scans: number;
};

/* No l/I/0/O — these get read off paper and typed by hand often enough. */
const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 7;

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

const rowToLink = (r: Record<string, unknown>): Link => ({
  id: String(r.id),
  code: String(r.code),
  ownerId: String(r.owner_id),
  title: String(r.title ?? ""),
  kind: String(r.kind ?? "url"),
  target: String(r.target),
  design: String(r.design ?? "{}"),
  active: Number(r.active) === 1,
  createdAt: String(r.created_at),
  updatedAt: String(r.updated_at),
  scans: Number(r.scans ?? 0),
});

/**
 * The redirect lookup. One indexed read on the hottest path in the app —
 * everything else about a link is loaded by the dashboard, not by a scanner
 * standing in front of a poster.
 */
export async function findByCode(code: string) {
  const { rows } = await db().execute({
    sql: "SELECT id, target, active FROM links WHERE code = ? LIMIT 1",
    args: [code],
  });
  const row = rows[0];
  if (!row) return null;
  return {
    id: String(row.id),
    target: String(row.target),
    active: Number(row.active) === 1,
  };
}

/**
 * Records a scan.
 *
 * Deliberately coarse: the country and city Vercel already derives at the
 * edge, and the platform family, which is what tells you whether to design
 * the landing page for a phone. No IP, no cookie, no full user agent — there
 * is nothing here that identifies the person who scanned.
 */
export async function recordScan(
  linkId: string,
  meta: {
    country?: string | null;
    city?: string | null;
    platform?: string | null;
    referrer?: string | null;
  },
) {
  await db().execute({
    sql: `INSERT INTO scans (link_id, scanned_at, country, city, platform, referrer)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [
      linkId,
      new Date().toISOString(),
      meta.country ?? null,
      meta.city ?? null,
      meta.platform ?? null,
      meta.referrer ?? null,
    ],
  });
}

export async function listLinks(ownerId: string): Promise<Link[]> {
  const { rows } = await db().execute({
    sql: `SELECT l.*, (SELECT COUNT(*) FROM scans s WHERE s.link_id = l.id) AS scans
          FROM links l WHERE l.owner_id = ? ORDER BY l.created_at DESC`,
    args: [ownerId],
  });
  return rows.map((r) => rowToLink(r as unknown as Record<string, unknown>));
}

export async function getLink(id: string, ownerId: string) {
  const { rows } = await db().execute({
    sql: `SELECT l.*, (SELECT COUNT(*) FROM scans s WHERE s.link_id = l.id) AS scans
          FROM links l WHERE l.id = ? AND l.owner_id = ? LIMIT 1`,
    args: [id, ownerId],
  });
  const row = rows[0];
  return row ? rowToLink(row as unknown as Record<string, unknown>) : null;
}

/**
 * Scans per day for the last `days` days, for the dashboard's little chart.
 * Days with no scans are filled in here rather than in SQL, so the chart has
 * a flat run instead of a gap.
 */
export async function scansByDay(linkId: string, days = 30) {
  const since = new Date(Date.now() - days * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const { rows } = await db().execute({
    sql: `SELECT substr(scanned_at, 1, 10) AS day, COUNT(*) AS n
          FROM scans WHERE link_id = ? AND scanned_at >= ?
          GROUP BY day`,
    args: [linkId, since],
  });

  const counts = new Map(rows.map((r) => [String(r.day), Number(r.n)]));
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(Date.now() - (days - 1 - i) * 86_400_000)
      .toISOString()
      .slice(0, 10);
    return { day, count: counts.get(day) ?? 0 };
  });
}

/**
 * Creates a link, retrying on the astronomically unlikely code collision
 * rather than trusting a single draw. The unique index is what actually
 * enforces it; this loop is how we react to it.
 */
export async function createLink(input: {
  ownerId: string;
  title: string;
  kind: string;
  target: string;
  design?: string;
}): Promise<Link> {
  const now = new Date().toISOString();

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    const id = crypto.randomUUID();
    try {
      await db().execute({
        sql: `INSERT INTO links (id, code, owner_id, title, kind, target, design, active, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        args: [
          id,
          code,
          input.ownerId,
          input.title,
          input.kind,
          input.target,
          input.design ?? "{}",
          now,
          now,
        ],
      });
      return {
        id,
        code,
        ownerId: input.ownerId,
        title: input.title,
        kind: input.kind,
        target: input.target,
        design: input.design ?? "{}",
        active: true,
        createdAt: now,
        updatedAt: now,
        scans: 0,
      };
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (!/UNIQUE/i.test(message)) throw e;
    }
  }
  throw new Error("Could not allocate a short code. Try again.");
}

/**
 * The point of the whole feature: re-pointing a code that is already
 * printed. Ownership is part of the WHERE clause rather than a check before
 * it, so there is no window between the two.
 */
export async function updateLink(
  id: string,
  ownerId: string,
  patch: { title?: string; target?: string; active?: boolean; design?: string },
) {
  const sets: string[] = [];
  const args: (string | number)[] = [];

  if (patch.title !== undefined) {
    sets.push("title = ?");
    args.push(patch.title);
  }
  if (patch.target !== undefined) {
    sets.push("target = ?");
    args.push(patch.target);
  }
  if (patch.active !== undefined) {
    sets.push("active = ?");
    args.push(patch.active ? 1 : 0);
  }
  if (patch.design !== undefined) {
    sets.push("design = ?");
    args.push(patch.design);
  }
  if (!sets.length) return getLink(id, ownerId);

  sets.push("updated_at = ?");
  args.push(new Date().toISOString(), id, ownerId);

  await db().execute({
    sql: `UPDATE links SET ${sets.join(", ")} WHERE id = ? AND owner_id = ?`,
    args,
  });
  return getLink(id, ownerId);
}

/**
 * Deleting a link breaks every printed copy of it, which is why the
 * dashboard offers deactivation first. The scans go with it — keeping
 * analytics for a code nobody owns any more would be the wrong default.
 */
export async function deleteLink(id: string, ownerId: string) {
  const { rowsAffected } = await db().execute({
    sql: "DELETE FROM links WHERE id = ? AND owner_id = ?",
    args: [id, ownerId],
  });
  if (rowsAffected > 0) {
    await db().execute({ sql: "DELETE FROM scans WHERE link_id = ?", args: [id] });
  }
  return rowsAffected > 0;
}
