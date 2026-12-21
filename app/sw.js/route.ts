import { createHash } from "crypto";
import { existsSync, readdirSync } from "fs";
import path from "path";
import { buildSw } from "@/lib/sw";

// Se genera una sola vez al compilar: archivo estático, sin coste de funciones.
export const dynamic = "force-static";

const PAGES = [
  "/", "/acerca-de", "/privacidad", "/licencia", "/manifest.webmanifest",
  "/icons/icon-192.png", "/icons/icon-512.png", "/og-image.webp",
];

export function GET() {
  const root = path.join(process.cwd(), ".next", "static");
  const files = existsSync(root)
    ? (readdirSync(root, { recursive: true }) as string[])
        // chunks/app/sw.js pertenece a esta ruta y Next no lo sirve (404).
        .filter((f) => /\.(m?js|css|woff2)$/.test(f) && !f.endsWith(path.join("app", "sw.js")))
        .map((f) => encodeURI(`/_next/static/${f.split(path.sep).join("/")}`))
        .sort()
    : [];
  const build = process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now());
  const version = createHash("sha256").update(build + files.join()).digest("hex").slice(0, 12);
  return new Response(buildSw(version, [...PAGES, ...files]), {
    headers: { "Content-Type": "application/javascript; charset=utf-8" },
  });
}
