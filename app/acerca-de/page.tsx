import type { Metadata } from "next";
import Image from "next/image";
import { StaticPage } from "@/components/StaticPage";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata(
  "Acerca de",
  "Qué es QR Pro: lector y generador de códigos QR gratuito, privado y sin cuenta, creado por Aitor Sánchez Gutiérrez.",
  "/acerca-de",
);

export default function AcercaDePage() {
  return (
    <StaticPage
      title="Acerca de QR Pro"
      intro="Un lector y generador de códigos QR de nivel profesional, completamente gratuito y privado. Sin planes, sin paywalls y sin cuenta: todo el mundo tiene la experiencia completa."
    >
      <Image
        src="/og-image.webp"
        width={1200}
        height={630}
        alt="QR Pro: escanea, revisa y decide. Lector y generador de códigos QR gratuito y privado"
        className="h-auto w-full rounded-2xl"
        priority
        unoptimized
      />
      <section>
        <h2>Qué hace</h2>
        <ul>
          <li>Escanea con la cámara códigos QR, DataMatrix, Aztec, PDF417 y códigos de barras 1D habituales (EAN, UPC, Code 128/39, ITF, Codabar…).</li>
          <li>Lee códigos desde imágenes, capturas de pantalla y PDF que arrastres o subas.</li>
          <li>Muestra siempre el contenido completo antes de abrir cualquier enlace, con avisos de seguridad.</li>
          <li>Guarda un historial local ilimitado con búsqueda, favoritos, carpetas, etiquetas y notas, exportable a CSV y JSON.</li>
          <li>Genera QR de texto, URL, Wi-Fi, contacto, correo, SMS, teléfono, evento y ubicación, con colores, degradados, logo y exportación PNG en alta resolución y SVG.</li>
          <li>Se instala como aplicación (PWA) y funciona sin conexión tras la primera visita.</li>
        </ul>
      </section>
      <section>
        <h2>Cómo está hecho</h2>
        <p>
          La decodificación ocurre siempre en tu dispositivo, con la librería de código abierto ZXing.
          No hay servidor que reciba tus imágenes ni tus escaneos, ni cuentas, ni anuncios. El historial se guarda en la base de datos local de tu navegador (IndexedDB).
        </p>
      </section>
      <section>
        <h2>Quién lo hace</h2>
        <p>
          QR Pro es una herramienta de Aitor Sánchez Gutiérrez, autor del{" "}
          <a href="https://aitorsanchez.pages.dev/" target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--accent)]">
            blog
          </a>{" "}
          y de{" "}
          <a href="https://aitorhub.vercel.app/" target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--accent)]">
            Aitor Hub
          </a>
          , una colección de herramientas web gratuitas. Para cualquier duda o propuesta, usa la{" "}
          <a href="https://aitorsanchez.pages.dev/contacto/" target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--accent)]">
            página de contacto
          </a>
          .
        </p>
      </section>
    </StaticPage>
  );
}
