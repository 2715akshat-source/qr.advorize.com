import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConfigured } from "@/lib/db";
import { createLink, listLinks } from "@/lib/links";
import { withScheme } from "@/lib/qr/types";

/**
 * The dynamic-code API.
 *
 * Every handler takes the owner from the session rather than the request
 * body — a client cannot name whose links it is reading or writing, which is
 * what keeps one account's codes out of another's.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const unconfigured = () =>
  NextResponse.json(
    { error: "Dynamic codes are not configured on this deployment." },
    { status: 503 },
  );

/** A destination has to be somewhere a browser can actually go. */
function validTarget(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const url = new URL(withScheme(raw.trim()));
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!dbConfigured()) return unconfigured();

  const links = await listLinks(userId);
  return NextResponse.json({ links });
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!dbConfigured()) return unconfigured();

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const target = validTarget((body as { target?: unknown }).target);
  if (!target) {
    return NextResponse.json(
      { error: "Give the code a destination — an http or https link." },
      { status: 400 },
    );
  }

  const title = String((body as { title?: unknown }).title ?? "").slice(0, 120);
  const kind = String((body as { kind?: unknown }).kind ?? "url").slice(0, 32);
  const design = JSON.stringify((body as { design?: unknown }).design ?? {}).slice(
    0,
    20_000,
  );

  const link = await createLink({ ownerId: userId, title, kind, target, design });
  return NextResponse.json({ link }, { status: 201 });
}
