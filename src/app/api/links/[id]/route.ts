import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConfigured } from "@/lib/db";
import { deleteLink, scansByDay, getLink, updateLink } from "@/lib/links";
import { withScheme } from "@/lib/qr/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

async function owner() {
  const { userId } = await auth();
  return userId;
}

/** The link plus its recent history, for the detail view. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await owner();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!dbConfigured())
    return NextResponse.json({ error: "Not configured." }, { status: 503 });

  const { id } = await params;
  const link = await getLink(id, userId);
  if (!link) return NextResponse.json({ error: "Not found." }, { status: 404 });

  return NextResponse.json({ link, history: await scansByDay(id) });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await owner();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!dbConfigured())
    return NextResponse.json({ error: "Not configured." }, { status: 503 });

  const { id } = await params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Expected JSON." }, { status: 400 });

  const patch: { title?: string; target?: string; active?: boolean } = {};

  if (body.target !== undefined) {
    const target = validTarget(body.target);
    if (!target) {
      return NextResponse.json(
        { error: "That destination is not an http or https link." },
        { status: 400 },
      );
    }
    patch.target = target;
  }
  if (body.title !== undefined) patch.title = String(body.title).slice(0, 120);
  if (body.active !== undefined) patch.active = Boolean(body.active);

  const link = await updateLink(id, userId, patch);
  if (!link) return NextResponse.json({ error: "Not found." }, { status: 404 });

  return NextResponse.json({ link });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await owner();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!dbConfigured())
    return NextResponse.json({ error: "Not configured." }, { status: 503 });

  const { id } = await params;
  const gone = await deleteLink(id, userId);
  if (!gone) return NextResponse.json({ error: "Not found." }, { status: 404 });

  return NextResponse.json({ ok: true });
}
