"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useAppStore } from "@/lib/store";

const ViewLoading = () => (
  <div className="min-h-[36rem] rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)] shadow-soft" role="status">
    Cargando…
  </div>
);
const Scanner = dynamic(() => import("@/components/Scanner").then((m) => m.Scanner), { loading: ViewLoading });
const Generator = dynamic(() => import("@/components/Generator").then((m) => m.Generator), { loading: ViewLoading });
const History = dynamic(() => import("@/components/History").then((m) => m.History), { loading: ViewLoading });
const ResultPanel = dynamic(() => import("@/components/ResultPanel").then((m) => m.ResultPanel));

export function HomeTool() {
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const result = useAppStore((s) => s.result);

  // Atajos de la PWA y enlaces /?vista=…
  useEffect(() => {
    const vista = new URLSearchParams(window.location.search).get("vista");
    if (vista === "escanear" || vista === "generar" || vista === "historial") setView(vista);
  }, [setView]);

  return (
    <div className="mx-auto mt-10 max-w-4xl">
      <AnimatePresence mode="wait" initial={false}>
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
              {result && <ResultPanel key={`${result.scannedAt}-${result.text}`} result={result} />}
            </div>
          )}
          {view === "generar" && <Generator />}
          {view === "historial" && <History />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
