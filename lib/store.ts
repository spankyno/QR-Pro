import { create } from "zustand";
import { persist } from "zustand/middleware";

export type View = "escanear" | "generar" | "historial";
export type ThemeChoice = "sistema" | "claro" | "oscuro";

export interface ScanResult {
  text: string;
  format: string;
  /** Bytes crudos en hexadecimal, si el decodificador los facilita. */
  rawHex?: string;
  errorCorrectionLevel?: string;
  scannedAt: number;
  source: "camara" | "archivo" | "manual" | "portapapeles";
  savedId?: number;
}

interface AppState {
  view: View;
  setView: (view: View) => void;
  result: ScanResult | null;
  setResult: (result: ScanResult | null) => void;
  setSavedId: (savedId: number) => void;
  /** Payload que el generador debe cargar (p. ej. «Generar QR desde este contenido»). */
  generatorSeed: string | null;
  setGeneratorSeed: (seed: string | null) => void;
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
  autoSave: boolean;
  setAutoSave: (value: boolean) => void;
  continuous: boolean;
  setContinuous: (value: boolean) => void;
  /** Se incrementa cuando cambia el historial, para refrescar la lista. */
  historyVersion: number;
  bumpHistory: () => void;
  toast: string | null;
  showToast: (message: string) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      view: "escanear",
      setView: (view) => set({ view }),
      result: null,
      setResult: (result) => set({ result }),
      setSavedId: (savedId) => set((s) => (s.result ? { result: { ...s.result, savedId } } : {})),
      generatorSeed: null,
      setGeneratorSeed: (generatorSeed) => set({ generatorSeed }),
      theme: "sistema",
      setTheme: (theme) => set({ theme }),
      autoSave: true,
      setAutoSave: (autoSave) => set({ autoSave }),
      continuous: false,
      setContinuous: (continuous) => set({ continuous }),
      historyVersion: 0,
      bumpHistory: () => set((s) => ({ historyVersion: s.historyVersion + 1 })),
      toast: null,
      showToast: (message) => {
        set({ toast: message });
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => set({ toast: null }), 3200);
      },
    }),
    {
      name: "qr-pro-preferencias",
      partialize: (s) => ({ theme: s.theme, autoSave: s.autoSave, continuous: s.continuous }),
    },
  ),
);

/** Aplica la clase .dark según la elección y el sistema. */
export function applyTheme(choice: ThemeChoice): void {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = choice === "oscuro" || (choice === "sistema" && prefersDark);
  document.documentElement.classList.toggle("dark", dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#0b0a14" : "#ffffff");
}
