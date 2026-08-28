import { NextResponse, type NextRequest } from "next/server";
import { dbConfigured } from "@/lib/db";
import { findByCode, recordScan } from "@/lib/links";
import { absolute } from "@/lib/seo";

/**
 * Where a dynamic code actually lands.
 *
 * This is the hottest path in the app — someone is standing in front of a
 * poster with a camera up — so it does one indexed read and redirects. The
 * scan is written after the response has been decided, and a failure to
 * write it never costs the visitor their redirect: analytics are not worth
 * a broken code.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Only ever bounce to the web. A short link is not a shell for tel: or
 *  javascript: URLs, whatever ends up in the column. */
function safeTarget(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** The platform family, from the one hint that is not identifying. */
function platformOf(req: NextRequest): string | null {
  const ua = req.headers.get("user-agent") ?? "";
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Android/i.test(ua)) return "Android";
  if (/Macintosh/i.test(ua)) return "macOS";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Linux/i.test(ua)) return "Linux";
  return null;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;

  if (!dbConfigured()) {
    return NextResponse.redirect(absolute("/?missing=1"), 302);
  }

  const link = await findByCode(code).catch(() => null);

  /* An unknown or paused code goes to a page that explains itself, rather
     than a 404 that leaves someone staring at a poster. */
  if (!link) return NextResponse.redirect(absolute("/scan/not-found"), 302);
  if (!link.active) return NextResponse.redirect(absolute("/scan/paused"), 302);

  const target = safeTarget(link.target);
  if (!target) return NextResponse.redirect(absolute("/scan/not-found"), 302);

  /* Fire and forget. The redirect does not wait on the write, and a database
     hiccup must never turn into a dead code. */
  void recordScan(link.id, {
    country: req.headers.get("x-vercel-ip-country"),
    city: req.headers.get("x-vercel-ip-city"),
    platform: platformOf(req),
    referrer: req.headers.get("referer"),
  }).catch(() => {});

  const res = NextResponse.redirect(target, 302);
  /* 302 plus no-store: the destination is editable, so nothing between here
     and the phone may remember where it pointed last time. */
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}
