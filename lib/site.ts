import type { Metadata } from "next";

/** URL pública del sitio. NEXT_PUBLIC_SITE_URL permite cambiarla (sin barra final). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://qr-pro-online.vercel.app").replace(/\/$/, "");

export const SITE_NAME = "QR Pro";
export const SITE_TITLE = "Lector y generador de QR gratis y privado | QR Pro";
export const SITE_DESCRIPTION =
  "Escanea códigos QR con la cámara, imágenes o PDF y crea QR personalizados. Gratis, sin cuenta y sin anuncios: todo se procesa en tu dispositivo.";

export const AUTHOR_NAME = "Aitor Sánchez Gutiérrez";
export const BLOG_URL = "https://aitorsanchez.pages.dev";
export const CONTACT_URL = "https://aitorsanchez.pages.dev/contacto";

export const OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "QR Pro: escanea, revisa y decide. Lector y generador de códigos QR gratuito y privado",
};

/** Metadatos por página: canonical y Open Graph propios (Next no los combina). */
export function pageMetadata(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website", locale: "es_ES", siteName: SITE_NAME,
      title: `${title} · ${SITE_NAME}`, description, url: path, images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: `${title} · ${SITE_NAME}`, description, images: [OG_IMAGE] },
  };
}

const person = { "@id": `${BLOG_URL}/#autor` };

export const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person", ...person, name: AUTHOR_NAME, url: BLOG_URL, sameAs: [BLOG_URL],
      contactPoint: { "@type": "ContactPoint", contactType: "customer support", url: CONTACT_URL, availableLanguage: "es" },
    },
    { "@type": "Blog", "@id": `${BLOG_URL}/#blog`, url: BLOG_URL, author: person },
    {
      "@type": "WebSite", "@id": `${SITE_URL}/#web`, url: `${SITE_URL}/`, name: SITE_NAME,
      inLanguage: "es", author: person, publisher: person,
    },
    {
      "@type": "WebApplication", "@id": `${SITE_URL}/#app`, url: `${SITE_URL}/`, name: SITE_NAME,
      description: SITE_DESCRIPTION, applicationCategory: "UtilitiesApplication",
      operatingSystem: "Web (navegador moderno)", inLanguage: "es", isAccessibleForFree: true,
      image: `${SITE_URL}${OG_IMAGE.url}`, author: person,
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      featureList: [
        "Escaneo de QR y códigos de barras con la cámara",
        "Lectura desde imágenes, capturas y PDF",
        "Generador QR con logo y degradados",
        "Historial local sin cuenta",
        "Funciona sin conexión (PWA)",
      ],
    },
  ],
};
