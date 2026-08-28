import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import LinkList, { type LinkRow } from "@/components/LinkList";
import TransitionLink from "@/components/TransitionLink";
import { Reveal } from "@/components/Reveal";
import { authEnabled } from "@/lib/auth";
import { dbConfigured } from "@/lib/db";
import { listLinks } from "@/lib/links";

/**
 * Every dynamic code this account owns.
 *
 * The route is behind the proxy's matcher, so an unauthenticated request
 * never reaches this file — the check here is what stops it rendering on a
 * deployment where dynamic codes were never configured.
 */

export const metadata: Metadata = {
  title: "My codes",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  if (!authEnabled || !dbConfigured()) notFound();

  const { userId } = await auth();
  if (!userId) notFound();

  const links = await listLinks(userId);
  const rows: LinkRow[] = links.map((l) => ({
    id: l.id,
    code: l.code,
    title: l.title,
    target: l.target,
    active: l.active,
    createdAt: l.createdAt,
    scans: l.scans,
  }));

  const total = rows.reduce((sum, l) => sum + l.scans, 0);

  return (
    <section className="shell pt-36 pb-24 md:pt-44">
      <div className="mb-14 flex flex-wrap items-end justify-between gap-8">
        <div>
          <p className="mb-6 text-[11px] font-semibold tracking-[0.25em] text-accent uppercase">
            {rows.length} {rows.length === 1 ? "code" : "codes"} · {total}{" "}
            {total === 1 ? "scan" : "scans"}
          </p>
          <h1 className="display text-[11vw] leading-[0.95] md:text-[5vw]">
            <Reveal immediate>My codes</Reveal>
          </h1>
        </div>

        <TransitionLink
          href="/#studio"
          data-cursor="hover"
          className="inline-flex h-12 items-center rounded-full bg-fg px-7 text-sm font-medium text-bg transition-colors hover:bg-accent"
        >
          Make another
        </TransitionLink>
      </div>

      <LinkList links={rows} />
    </section>
  );
}
