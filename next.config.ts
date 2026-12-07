import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * In production Caddy sends /api to the backend, so the frontend never proxies. In development
 * (or a build made with QEIT_API_ORIGIN set) Next forwards /api to the API itself.
 */
const apiOrigin = process.env.QEIT_API_ORIGIN ?? "http://localhost:4000";
const proxyApi = process.env.NODE_ENV === "development" || Boolean(process.env.QEIT_API_ORIGIN);

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // The development badge would sit over the page's own buttons; errors still show.
  devIndicators: false,
  async rewrites() {
    return proxyApi ? [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }] : [];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default withNextIntl(config);
