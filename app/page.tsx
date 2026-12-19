"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck, ShieldCheck, WifiOff, Zap } from "lucide-react";
import dynamic from "next/dynamic";
import { ResultPanel } from "@/components/ResultPanel";
import { useAppStore, type View } from "@/lib/store";

// Las vistas se cargan bajo demanda: ZXing, Dexie y el generador quedan
// fuera del bundle inicial y la portada pinta al instante.
const ViewLoading = () => (
  <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)] shadow-soft" role="status">
    Cargando…
  </div>
);
const Scanner = dynamic(() => import("@/components/Scanner").then((m) => m.Scanner), { loading: ViewLoading });
const Generator = dynamic(() => import("@/components/Generator").then((m) => m.Generator), { loading: ViewLoading });
const History = dynamic(() => import("@/components/History").then((m) => m.History), { loading: ViewLoading });

const HIGHLIGHTS = [
  { icon: Zap, title: "Rápido de verdad", text: "Decodificación instantánea en tu dispositivo, sin esperar a ningún servidor." },
  { icon: ShieldCheck, title: "Privado por diseño", text: "Sin cuenta, sin anuncios y sin rastreo. Tu historial vive solo en tu navegador." },
  { icon: WifiOff, title: "Funciona sin conexión", text: "Instálala como app (PWA) y escanea o genera códigos aunque no haya red." },
  { icon: BadgeCheck, title: "Todo desbloqueado", text: "Una sola versión gratuita con todas las funciones. Sin planes ni paywalls." },
];

function HomeContent() {
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const result = useAppStore((s) => s.result);
  const searchParams = useSearchParams();

  useEffect(() => {
    const vista = searchParams.get("vista");
    if (vista === "escanear" || vista === "generar" || vista === "historial") {
      setView(vista as View);
    }
    // Solo al montar / cuando cambia la URL (shortcuts de la PWA).
  }, [searchParams, setView]);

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

      <div className="mx-auto mt-10 max-w-4xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            {view === "escanear" && (
              <div className="space-y-5">
                <Scanner />
                {result && (
                  <ResultPanel key={`${result.scannedAt}-${result.text}`} result={result} />
                )}
              </div>
            )}
            {view === "generar" && <Generator />}
            {view === "historial" && <History />}
          </motion.div>
        </AnimatePresence>
      </div>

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

export default function HomePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-16 text-center text-[var(--muted)]">Cargando QR Pro…</div>}>
      <HomeContent />
    </Suspense>
  );
}
