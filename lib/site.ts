/**
 * URL pública del sitio. Opcional: define NEXT_PUBLIC_SITE_URL en Vercel
 * cuando tengas el dominio definitivo (sin barra final). Sin ella se usa
 * un marcador para canonical/OG/sitemap; la app funciona igual.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://qr-pro.vercel.app").replace(/\/$/, "");

export const SITE_NAME = "QR Pro";
export const SITE_DESCRIPTION =
  "Lector y generador de códigos QR profesional, gratuito y privado: escanea con la cámara o desde imágenes y PDF, genera QR personalizados y guarda tu historial solo en tu dispositivo. Sin cuenta, sin anuncios, sin paywalls.";
