import createNextIntlPlugin from "next-intl/plugin";

/*
 * Plain JavaScript on purpose: on a server where Next.js falls back to its WebAssembly
 * compiler (older Linux, see README › Déploiement), a `next.config.ts` cannot be compiled
 * and the build stops before it starts. Tailwind runs through PostCSS (postcss.config.mjs),
 * so the CSS builds the same with Turbopack and webpack.
 */

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // Guest links carry their secret in the path: other sites only ever see the origin.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

/** Personal pages: a guest link or the back-office must never end up in a search engine. */
const privatePageHeaders = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

/** @type {import("next").NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/:locale/g/:path*", headers: privatePageHeaders },
      { source: "/:locale/admin/:path*", headers: privatePageHeaders },
      { source: "/:locale/admin", headers: privatePageHeaders },
    ];
  },
  // Every guest page is personal (one reservation, one clock) and every admin
  // page is behind a session, so there is little to prerender. Cache Components
  // stays off until a page actually benefits from it.
  cacheComponents: false,
  // The native SQLite driver must not be bundled.
  serverExternalPackages: ["@libsql/client"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default withNextIntl(nextConfig);
