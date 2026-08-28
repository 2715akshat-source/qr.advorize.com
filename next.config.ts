import type { NextConfig } from "next";

const BUILD_TIME = new Date().toISOString();

const nextConfig: NextConfig = {
  env: { BUILD_TIME },

  /* Every code is made in the browser, so every page is static. */
  reactStrictMode: true,

  /* This app sits inside the advorize repo, which has its own lockfile —
     say which root is ours so Turbopack does not have to guess. */
  turbopack: { root: __dirname },

  /*
   * Slugs people and other sites guess at. A permanent redirect keeps the
   * link working without publishing a second URL for the same page.
   */
  async redirects() {
    return [
      { source: "/qr-code-generator", destination: "/", permanent: true },
      { source: "/wifi-qr-code", destination: "/wifi-qr-code-generator", permanent: true },
      { source: "/vcard-qr-code", destination: "/vcard-qr-code-generator", permanent: true },
      { source: "/upi-qr-code", destination: "/upi-payment-qr-code-generator", permanent: true },
      { source: "/whatsapp-qr-code", destination: "/whatsapp-qr-code-generator", permanent: true },
      { source: "/qr-code-with-logo", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
