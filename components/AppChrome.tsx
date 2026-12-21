"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { applyTheme, useAppStore } from "@/lib/store";
import { Button } from "./ui/ui";

/** Tema, service worker (PWA), aviso de actualización y toast global. */
export function AppChrome() {
  const theme = useAppStore((s) => s.theme);
  const toast = useAppStore((s) => s.toast);
  const [updateReady, setUpdateReady] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== "sistema") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("sistema");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        // Puede haber ya una versión en espera de una visita anterior.
        if (registration.waiting && navigator.serviceWorker.controller && !cancelled) {
          setUpdateReady(registration);
        }
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller && !cancelled) {
              setUpdateReady(registration);
            }
          });
        });
      })
      .catch(() => {
        /* Sin service worker la app sigue funcionando online. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const applyUpdate = () => {
    updateReady?.waiting?.postMessage({ type: "SKIP_WAITING" });
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), {
      once: true,
    });
    setUpdateReady(null);
  };

  return (
    <>
      <AnimatePresence>
        {toast && (
          <motion.div
            key="toast"
            role="status"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-2xl bg-[var(--text)] px-4 py-3 text-sm font-medium text-[var(--bg)] shadow-lift"
          >
            <CheckCircle2 size={17} aria-hidden />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {updateReady && (
          <motion.div
            key="update"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-lift"
          >
            <p className="text-sm font-medium">Hay una versión nueva de QR Pro.</p>
            <Button size="sm" onClick={applyUpdate}>
              <RefreshCw size={15} aria-hidden /> Actualizar
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setUpdateReady(null)}>
              Ahora no
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
