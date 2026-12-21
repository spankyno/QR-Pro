import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Content-Security-Policy: todo es local (sin CDNs ni APIs externas).
// - script-src necesita 'unsafe-inline' para el script de tema y el arranque de Next.
// - worker-src blob: para el worker de PDF.js y el service worker.
// - media-src/img-src blob: para la cámara y las imágenes subidas por el usuario.
// Panel de estadísticas del autor.
const tracker = "https://aitors-hub-dashboard.asanchezgu.workers.dev";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${tracker}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${tracker}`,
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  `connect-src 'self' ${tracker}`,
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // La cámara solo puede usarla esta propia página (necesario para escanear).
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    const dayCache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
    return [
      { source: "/icons/:file*", headers: dayCache },
      { source: "/og-image.:ext", headers: dayCache },
      { source: "/(.*)", headers: securityHeaders },
      {
        // El service worker nunca debe servirse desde una caché vieja.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
