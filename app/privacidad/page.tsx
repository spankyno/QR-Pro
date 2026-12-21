import type { Metadata } from "next";
import { StaticPage } from "@/components/StaticPage";
import { CONTACT_URL, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata(
  "Privacidad",
  "Privacidad de QR Pro: decodificación en tu dispositivo, historial solo local, sin cuentas ni anuncios.",
  "/privacidad",
);

export default function PrivacidadPage() {
  return (
    <StaticPage
      title="Privacidad"
      intro="Texto provisional a la espera del documento definitivo del autor. Lo que sigue describe fielmente cómo funciona hoy QR Pro."
    >
      <section>
        <h2>Lo esencial</h2>
        <ul>
          <li><strong>Decodificación en tu dispositivo:</strong> la cámara, las imágenes y los PDF se procesan en tu navegador. Nada de eso se sube a ningún servidor.</li>
          <li><strong>Historial solo local:</strong> tus escaneos y QR generados se guardan en IndexedDB, en tu navegador. No se sincronizan ni se comparten.</li>
          <li><strong>Cámara solo con tu permiso:</strong> se activa únicamente cuando pulsas «Activar cámara» y se detiene al salir de la vista o pulsar «Detener cámara».</li>
          <li><strong>Sin cuentas:</strong> no necesitas registrarte ni dar ningún dato personal.</li>
          <li><strong>Sin anuncios.</strong> Las preferencias (tema, escaneo continuo, guardado automático) se guardan localmente en tu navegador.</li>
        </ul>
      </section>
      <section>
        <h2>Qué se guarda en tu navegador</h2>
        <ul>
          <li>Historial de escaneos y de QR generados (IndexedDB), si tienes activado el guardado automático.</li>
          <li>Preferencias de la interfaz (almacenamiento local).</li>
          <li>Una caché de los archivos de la aplicación para que funcione sin conexión (service worker).</li>
        </ul>
        <p>
          Puedes borrarlo todo en cualquier momento eliminando los datos de este sitio en los ajustes de
          tu navegador, o escaneo a escaneo desde el historial. Antes de borrar, puedes exportar una copia
          en CSV o JSON.
        </p>
      </section>
      <section>
        <h2>Estadísticas de uso</h2>
        <p>
          QR Pro carga un script de seguimiento para el panel de estadísticas del autor (Aitor’s Hub
          Dashboard), alojado en Cloudflare Workers. Al cargarlo, tu navegador contacta con ese servidor,
          que recibe datos técnicos de la conexión, como la dirección IP y el tipo de navegador. La
          aplicación no le entrega tus imágenes, el contenido de tus escaneos ni tu historial.
        </p>
      </section>
      <section>
        <h2>Enlaces que abres</h2>
        <p>
          Cuando decides abrir un enlace escaneado, tu navegador visita ese sitio de terceros, que tendrá
          su propia política de privacidad. QR Pro te muestra antes el contenido completo y los avisos de
          seguridad para que decidas con información.
        </p>
      </section>
      <section>
        <h2>Contacto</h2>
        <p>
          Para cualquier cuestión de privacidad, escribe a través de la{" "}
          <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--accent)]">
            página de contacto
          </a>
          .
        </p>
      </section>
    </StaticPage>
  );
}
