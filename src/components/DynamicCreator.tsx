"use client";

import { useState } from "react";
import { SignUpButton, Show } from "@clerk/nextjs";
import { authEnabled, dynamicEnabled } from "@/lib/auth";

/**
 * Making a code whose destination can be changed after it is printed.
 *
 * This is the one part of the studio that needs an account, and the copy is
 * blunt about why: a dynamic code has to resolve through a server, so the
 * destination has to live somewhere, so somebody has to own it.
 *
 * Three states, and it is worth being explicit about all of them, because a
 * button that fails is worse than a button that is honestly absent:
 *   - the feature is not switched on for this deployment
 *   - it is, but nobody is signed in
 *   - it is, and they are
 *
 * On success it hands the short link up to the studio, which then designs and
 * exports it exactly like any other payload.
 */

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="panel p-6 md:p-8">
      <h2 className="panel-label mb-2">Trackable code</h2>
      <p className="mb-6 max-w-[62ch] text-[14px] leading-relaxed text-muted">
        A dynamic code encodes a short link we resolve, so you can re-point it
        after it is printed and count the scans. That needs somewhere to keep
        the destination — which is the one reason this half asks you to sign
        in. Everything else on this page stays free and account-free.
      </p>
      {children}
    </div>
  );
}

/** Clerk's components need a provider, which is only mounted where Clerk is
 *  configured — so the signed-out/in split is only reachable behind this. */
function CreateForm({
  onCreated,
  created,
}: {
  onCreated: (shortUrl: string) => void;
  created: string | null;
}) {
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, target, kind: "url" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "That did not work.");
      onCreated(`${window.location.origin}/r/${data.link.code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-4">
        <label className="min-w-[180px] flex-1 basis-[45%]">
          <span className="mb-2 block text-[13px] text-muted">
            Name it — for you, not the scanner
          </span>
          <input
            className="field"
            value={title}
            placeholder="Autumn window poster"
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <label className="min-w-[180px] flex-1 basis-[45%]">
          <span className="mb-2 block text-[13px] text-muted">
            Destination<span className="text-accent"> *</span>
          </span>
          <input
            className="field"
            value={target}
            placeholder="advorize.com/offer"
            onChange={(e) => setTarget(e.target.value)}
          />
        </label>
      </div>

      <button
        onClick={create}
        disabled={busy || !target.trim()}
        data-cursor="hover"
        className="mt-5 inline-flex h-12 items-center rounded-full bg-fg px-7 text-sm font-medium text-bg transition-colors hover:bg-accent disabled:opacity-40"
      >
        {busy ? "Creating…" : created ? "Create another" : "Create trackable code"}
      </button>

      {error && <p className="mt-3 text-[13px] text-accent">{error}</p>}
    </>
  );
}

export default function DynamicCreator({
  onCreated,
  created,
}: {
  onCreated: (shortUrl: string) => void;
  created: string | null;
}) {
  /* Not switched on here. Say so plainly — the alternative is a button that
     returns a 503, which teaches someone the tool is broken. */
  if (!dynamicEnabled || !authEnabled) {
    return (
      <Frame>
        <p className="rounded-2xl border border-line px-5 py-4 text-[14px] leading-relaxed text-muted">
          Trackable codes are not switched on yet. Every static code on this
          page works today, and nothing about them will change when they are —
          a static code you make now keeps working forever either way.
        </p>
      </Frame>
    );
  }

  return (
    <Frame>
      <Show when="signed-out">
        <SignUpButton mode="modal">
          <button
            data-cursor="hover"
            className="inline-flex h-12 items-center rounded-full bg-fg px-7 text-sm font-medium text-bg transition-colors hover:bg-accent"
          >
            Create a free account
          </button>
        </SignUpButton>
        <p className="mt-3 text-[13px] text-muted">
          Free, and only needed for trackable codes.
        </p>
      </Show>

      <Show when="signed-in">
        <CreateForm onCreated={onCreated} created={created} />
      </Show>
    </Frame>
  );
}
