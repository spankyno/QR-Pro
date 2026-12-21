import type { Metadata } from "next";
import { StaticPage } from "@/components/StaticPage";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata(
  "Licencia",
  "Licencia y créditos de QR Pro y de las librerías de código abierto que utiliza.",
  "/licencia",
);

export default function LicenciaPage() {
  return (
    <StaticPage
      title="Licencia"
      intro="Texto provisional a la espera del documento definitivo del autor."
    >
      <section>
        <h2>Uso de QR Pro</h2>
        <p>
          QR Pro se ofrece de forma gratuita, con todas sus funciones desbloqueadas, para uso personal y
          profesional. Autor: Aitor Sánchez Gutiérrez. © 2026 - Todos los derechos reservados.
        </p>
        <p>
          Los códigos QR que generes con esta herramienta son tuyos: puedes usarlos, imprimirlos y
          distribuirlos libremente, también con fines comerciales.
        </p>
      </section>
      <section>
        <h2>Sin garantía</h2>
        <p>
          La aplicación se ofrece «tal cual», sin garantía de ningún tipo. Revisa siempre el contenido de
          un código antes de abrirlo o de imprimirlo en serie, y comprueba que tus QR generados se leen
          correctamente con otro dispositivo antes de una tirada grande.
        </p>
      </section>
      <section>
        <h2>Librerías de código abierto</h2>
        <p>QR Pro se apoya en proyectos libres, cada uno con su propia licencia (principalmente MIT y Apache 2.0):</p>
        <ul>
          <li>ZXing (@zxing/browser y @zxing/library) — decodificación de códigos.</li>
          <li>PDF.js (pdfjs-dist) — lectura de PDF en el navegador.</li>
          <li>node-qrcode — cálculo de la matriz del QR generado.</li>
          <li>Dexie — base de datos local IndexedDB.</li>
          <li>Next.js, React, Tailwind CSS, Framer Motion, Lucide y Zustand — interfaz.</li>
        </ul>
      </section>
    </StaticPage>
  );
}
