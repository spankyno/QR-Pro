import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AppChrome } from "@/components/AppChrome";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "QR Pro — Lector y generador de códigos QR gratuito y privado",
    template: "%s · QR Pro",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Aitor Sánchez Gutiérrez", url: "https://aitorsanchez.pages.dev/" }],
  keywords: [
    "lector QR", "escanear QR", "generador QR", "código QR", "DataMatrix", "Aztec",
    "PDF417", "código de barras", "QR Wi-Fi", "QR vCard", "privacidad",
  ],
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: SITE_NAME,
    title: "QR Pro — Lector y generador de códigos QR gratuito y privado",
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "QR Pro, lector y generador de códigos QR" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "QR Pro — Lector y generador de códigos QR",
    description: SITE_DESCRIPTION,
    images: ["/og-image.png"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0a14" },
  ],
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Web (navegador moderno)",
  inLanguage: "es",
  author: { "@type": "Person", name: "Aitor Sánchez Gutiérrez", url: "https://aitorsanchez.pages.dev/" },
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  featureList: [
    "Escaneo QR y códigos de barras con la cámara",
    "Lectura desde imágenes, capturas y PDF",
    "Generador QR personalizable con logo y degradados",
    "Historial local privado sin cuenta",
    "Funciona sin conexión (PWA)",
  ],
};

// Aplica el tema guardado antes del primer pintado (sin destello).
const themeScript = `(function(){try{var raw=localStorage.getItem('qr-pro-preferencias');var theme=raw?JSON.parse(raw).state.theme:'sistema';var dark=theme==='oscuro'||(theme==='sistema'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(dark)document.documentElement.classList.add('dark');}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-white"
        >
          Saltar al contenido
        </a>
        <Header />
        <main id="contenido" className="flex-1">
          {children}
        </main>
        <Footer />
        <AppChrome />
      </body>
    </html>
  );
}
