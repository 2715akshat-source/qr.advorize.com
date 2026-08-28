import { NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

/**
 * Next 16 renamed the middleware convention to `proxy`; this is the same
 * file, under the name the framework now looks for.
 *
 * Almost everything here is public — the point of the free studio is that it
 * works without an account. Only the dashboard and the API behind it need a
 * session.
 *
 * With no Clerk keys configured, Clerk is never mounted and every request
 * passes straight through, so a deployment without them is simply the free
 * studio on its own rather than a site that 500s.
 */
const isProtected = createRouteMatcher(["/dashboard(.*)", "/api/links(.*)"]);

const guarded = clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();
});

export default process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  ? guarded
  : () => NextResponse.next();

export const config = {
  matcher: [
    /* Everything except static files and Next internals. */
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/:path*",
  ],
};
