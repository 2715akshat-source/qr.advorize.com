/**
 * Whether this deployment has an identity provider at all.
 *
 * The free studio is the product for most visitors and it must keep working
 * on a checkout with no keys in it — so Clerk is mounted only when it has
 * been configured, and every signed-in surface checks this first. Without
 * keys the site is exactly what it was before dynamic codes existed.
 */
export const authEnabled = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
);

/** Both halves have to be present for a dynamic code to work end to end. */
export const dynamicEnabled =
  authEnabled && Boolean(process.env.NEXT_PUBLIC_DYNAMIC_ENABLED);
