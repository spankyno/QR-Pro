import { BadgeCheck, ShieldCheck, WifiOff, Zap } from "lucide-react";
import { HomeTool } from "@/components/HomeTool";

const HIGHLIGHTS = [
  { icon: Zap, title: "Rápido de verdad", text: "Decodificación instantánea en tu dispositivo, sin esperar a ningún servidor." },
  { icon: ShieldCheck, title: "Privado por diseño", text: "Sin cuenta ni anuncios. Tu historial y tus escaneos se quedan en tu navegador." },
  { icon: WifiOff, title: "Funciona sin conexión", text: "Instálala como app (PWA) y escanea o genera códigos aunque no haya red." },
  { icon: BadgeCheck, title: "Todo desbloqueado", text: "Una sola versión gratuita con todas las funciones. Sin planes ni paywalls." },
];

// Componente de servidor: el texto llega en el HTML inicial (SEO y LCP).
export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          Escanea. Revisa.{" "}
          <span className="bg-gradient-to-r from-[#6d5cff] to-[#2dd4a7] bg-clip-text text-transparent">
            Tú decides.
          </span>
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--muted)] sm:text-lg">
          El lector de códigos QR profesional, gratuito y privado: cámara, imágenes y PDF,
          historial local y un generador completo. Nada sale de tu dispositivo y nada se abre
          sin que lo veas antes.
        </p>
      </div>

      <HomeTool />

      <section aria-label="Ventajas de QR Pro" className="mx-auto mt-14 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
          <article key={title} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-soft">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Icon size={19} aria-hidden />
            </span>
            <h2 className="mt-3 text-sm font-bold">{title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{text}</p>
          </article>
        ))}
      </section>

      <section className="mx-auto mt-10 max-w-3xl rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-soft sm:p-8">
        <h2 className="text-lg font-bold">Seguridad ante códigos QR maliciosos</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-[var(--muted)]">
          <p>
            Un código QR puede esconder cualquier enlace: una web de suplantación, una descarga o una
            página que pide tus claves. Por eso QR Pro te muestra <strong className="text-[var(--text)]">siempre el contenido
            completo antes de abrir nada</strong>, con el protocolo y el dominio bien visibles, y te avisa si el
            enlace va sin cifrar, usa un acortador o un dominio con punycode que imita a otro.
          </p>
          <p>
            Además, los esquemas peligrosos (<code className="font-mono">javascript:</code>,{" "}
            <code className="font-mono">data:</code>, <code className="font-mono">file:</code>…) se bloquean
            directamente: no hay botón para abrirlos. Y como todo se decodifica en tu dispositivo, ni la
            imagen de la cámara ni el contenido escaneado viajan a ningún servidor.
          </p>
        </div>
      </section>
    </div>
  );
}
