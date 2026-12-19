import Link from "next/link";
import { QrCode, ShieldCheck } from "lucide-react";

const LINKS = [
  { label: "Acerca de", href: "/acerca-de", external: false },
  { label: "Blog", href: "https://aitorsanchez.pages.dev/", external: true },
  { label: "Aitor Hub", href: "https://aitorhub.vercel.app/", external: true },
  { label: "Contacto", href: "https://aitorsanchez.pages.dev/contacto/", external: true },
  { label: "Privacidad", href: "/privacidad", external: false },
  { label: "Licencia", href: "/licencia", external: false },
];

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
              <QrCode size={19} aria-hidden />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-bold">QR Pro</p>
              <p className="flex items-center gap-1 text-xs text-[var(--muted)]">
                <ShieldCheck size={13} aria-hidden />
                Todo se procesa en tu dispositivo. Sin cuentas ni anuncios.
              </p>
            </div>
          </div>
          <nav aria-label="Enlaces del pie de página">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
              {LINKS.map((link) => (
                <li key={link.label}>
                  {link.external ? (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link href={link.href} className="text-[var(--muted)] transition-colors hover:text-[var(--accent)]">
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="mt-8 border-t border-[var(--border)] pt-5 text-center text-xs text-[var(--muted)]">
          Autor: Aitor Sánchez Gutiérrez. © 2026 - Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
