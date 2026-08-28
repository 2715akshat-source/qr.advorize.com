import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SignIn } from "@clerk/nextjs";
import { authEnabled } from "@/lib/auth";

/**
 * The hosted sign-in page.
 *
 * Most people meet Clerk through the modal on the studio, but the proxy
 * redirects here when an unauthenticated request reaches /dashboard, so the
 * route has to exist. The catch-all segment is what lets Clerk own its own
 * sub-steps — factor two, reset, SSO callback — under the one path.
 */
export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  if (!authEnabled) notFound();

  return (
    <section className="shell flex min-h-[80vh] items-center justify-center pt-36 pb-24">
      <SignIn />
    </section>
  );
}
