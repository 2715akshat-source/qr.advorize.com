"use client";

import { SignInButton, SignUpButton, Show, UserButton } from "@clerk/nextjs";
import TransitionLink from "./TransitionLink";

/**
 * Sign in, sign up, and the account button — the only place an account is
 * ever mentioned in the header. It renders nothing at all when Clerk has not
 * been configured, so the free studio never advertises a door that is not
 * there.
 */
export default function AuthControls() {
  return (
    <>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button
            data-cursor="hover"
            className="hidden h-11 items-center rounded-full border border-line px-5 text-sm transition-colors hover:border-fg sm:inline-flex"
          >
            Sign in
          </button>
        </SignInButton>
        <SignUpButton mode="modal">
          <button
            data-cursor="hover"
            className="hidden h-11 items-center rounded-full bg-fg px-5 text-sm font-medium text-bg transition-colors hover:bg-accent lg:inline-flex"
          >
            Track a code
          </button>
        </SignUpButton>
      </Show>

      <Show when="signed-in">
        <TransitionLink
          href="/dashboard"
          data-cursor="hover"
          className="hidden h-11 items-center rounded-full border border-line px-5 text-sm transition-colors hover:border-fg sm:inline-flex"
        >
          My codes
        </TransitionLink>
        <UserButton />
      </Show>
    </>
  );
}
