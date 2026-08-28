"use client";

import { useMemo, useState } from "react";
import { defaultDesign } from "@/lib/qr/design";
import { renderQr } from "@/lib/qr/render";
import { filenameFor, saveQr } from "@/lib/qr/export";

/**
 * The dashboard list.
 *
 * One row per dynamic code, and the only edit that matters — where it points
 * — is inline, because the reason someone opens this page is that a printed
 * code needs to go somewhere else now.
 */

export type LinkRow = {
  id: string;
  code: string;
  title: string;
  target: string;
  active: boolean;
  createdAt: string;
  scans: number;
};

function Row({
  link,
  origin,
  onChange,
  onRemove,
}: {
  link: LinkRow;
  origin: string;
  onChange: (patch: Partial<LinkRow>) => void;
  onRemove: () => void;
}) {
  const [target, setTarget] = useState(link.target);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const shortUrl = `${origin}/r/${link.code}`;
  const dirty = target.trim() !== link.target;

  /* The thumbnail is the plain black code — the design someone printed lives
     in their own export, and guessing at it here would be misleading. */
  const thumb = useMemo(
    () => renderQr(shortUrl, { ...defaultDesign, margin: 2 }).svg,
    [shortUrl],
  );

  async function patch(body: Partial<LinkRow>) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/links/${link.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "That did not save.");
      onChange(body);
      setTarget(data.link.target);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not save.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const res = await fetch(`/api/links/${link.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("That did not delete.");
      onRemove();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not delete.");
      setBusy(false);
    }
  }

  return (
    <div className="border-line grid gap-6 border-b py-8 md:grid-cols-[96px_minmax(0,1fr)_auto] md:items-start">
      <div
        className="h-24 w-24 rounded-xl border border-line bg-white p-1.5 [&>svg]:h-full [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: thumb }}
      />

      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-3">
          <h3 className="display text-xl">{link.title || "Untitled code"}</h3>
          {!link.active && (
            <span className="rounded-full border border-line px-2.5 py-0.5 text-[11px] text-muted uppercase">
              Paused
            </span>
          )}
        </div>

        <p className="mt-1 font-mono text-[13px] text-muted">{shortUrl}</p>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="min-w-[240px] flex-1">
            <span className="mb-2 block text-[13px] text-muted">
              Points at
            </span>
            <input
              className="field"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </label>
          <button
            onClick={() => patch({ target: target.trim() })}
            disabled={!dirty || busy}
            data-cursor="hover"
            className="inline-flex h-11 items-center rounded-full bg-fg px-5 text-sm font-medium text-bg transition-colors hover:bg-accent disabled:opacity-30"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </div>

        {error && <p className="mt-3 text-[13px] text-accent">{error}</p>}
      </div>

      <div className="flex flex-col items-start gap-3 md:items-end">
        <div className="md:text-right">
          <div className="display text-3xl tabular-nums">{link.scans}</div>
          <div className="text-[12px] text-muted">
            {link.scans === 1 ? "scan" : "scans"}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-[13px] text-muted md:justify-end">
          <button
            onClick={() =>
              saveQr({
                svg: renderQr(shortUrl, defaultDesign).svg,
                format: "svg",
                size: 1024,
                filename: filenameFor("dynamic"),
                background: "#ffffff",
              })
            }
            data-cursor="hover"
            className="underline-grow"
          >
            SVG
          </button>
          <button
            onClick={() => patch({ active: !link.active })}
            data-cursor="hover"
            className="underline-grow"
          >
            {link.active ? "Pause" : "Resume"}
          </button>
          {confirming ? (
            <>
              <button
                onClick={remove}
                data-cursor="hover"
                className="underline-grow text-accent"
              >
                Really delete
              </button>
              <button
                onClick={() => setConfirming(false)}
                data-cursor="hover"
                className="underline-grow"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              data-cursor="hover"
              className="underline-grow"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LinkList({ links: initial }: { links: LinkRow[] }) {
  const [links, setLinks] = useState(initial);

  /* Rendered client-side so the short link matches whatever host the person
     is actually on — preview deployments included. */
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  if (!links.length) {
    return (
      <p className="max-w-[52ch] text-lg leading-relaxed text-muted">
        No trackable codes yet. Make one at the bottom of the studio — it is
        the same designer, with a destination you can change afterwards.
      </p>
    );
  }

  return (
    <div className="border-line border-t">
      {links.map((link) => (
        <Row
          key={link.id}
          link={link}
          origin={origin}
          onChange={(patch) =>
            setLinks((all) =>
              all.map((l) => (l.id === link.id ? { ...l, ...patch } : l)),
            )
          }
          onRemove={() =>
            setLinks((all) => all.filter((l) => l.id !== link.id))
          }
        />
      ))}
    </div>
  );
}
