"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { History, Monitor, Moon, QrCode, ScanLine, Sparkles, Sun } from "lucide-react";
import { applyTheme, useAppStore, type ThemeChoice, type View } from "@/lib/store";
import { cn } from "@/lib/utils";

const VIEWS: Array<{ id: View; label: string; icon: typeof ScanLine }> = [
  { id: "escanear", label: "Escanear", icon: ScanLine },
  { id: "generar", label: "Generar", icon: Sparkles },
  { id: "historial", label: "Historial", icon: History },
];

const THEMES: Array<{ id: ThemeChoice; label: string; icon: typeof Sun }> = [
  { id: "claro", label: "Tema claro", icon: Sun },
  { id: "sistema", label: "Tema del sistema", icon: Monitor },
  { id: "oscuro", label: "Tema oscuro", icon: Moon },
];

export function Header() {
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const pathname = usePathname();
  const router = useRouter();
  const onHome = pathname === "/";

  const goView = (v: View) => {
    setView(v);
    if (!onHome) router.push(`/?vista=${v}`);
    else window.history.replaceState(null, "", v === "escanear" ? "/" : `/?vista=${v}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="QR Pro, inicio">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent)] text-white shadow-lift">
            <QrCode size={22} strokeWidth={2.2} aria-hidden />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-bold tracking-tight">QR Pro</span>
            <span className="hidden text-[11px] font-medium text-[var(--muted)] sm:block">
              Gratis · Privado · Sin cuenta
            </span>
          </span>
        </Link>

        <nav aria-label="Secciones principales" className="hidden items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1 sm:flex">
          {VIEWS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => goView(id)}
              aria-current={onHome && view === id ? "page" : undefined}
              className={cn(
                "flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium transition-colors",
                onHome && view === id
                  ? "bg-[var(--accent)] text-white shadow-soft"
                  : "text-[var(--muted)] hover:text-[var(--text)]",
              )}
            >
              <Icon size={16} aria-hidden />
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1" role="group" aria-label="Tema">
          {THEMES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-pressed={theme === id}
              onClick={() => {
                setTheme(id);
                applyTheme(id);
              }}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-xl transition-colors",
                theme === id ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--muted)] hover:text-[var(--text)]",
              )}
            >
              <Icon size={16} aria-hidden />
            </button>
          ))}
        </div>
      </div>

      {/* Navegación móvil */}
      <nav aria-label="Secciones principales" className="flex gap-1 px-4 pb-3 sm:hidden">
        {VIEWS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => goView(id)}
            aria-current={onHome && view === id ? "page" : undefined}
            className={cn(
              "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-medium transition-colors",
              onHome && view === id
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)]",
            )}
          >
            <Icon size={16} aria-hidden />
            {label}
          </button>
        ))}
      </nav>
    </header>
  );
}
