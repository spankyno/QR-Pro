import type { ReactNode } from "react";

export function StaticPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">{intro}</p>
      <div className="mt-8 space-y-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-soft sm:p-8 [&_h2]:text-lg [&_h2]:font-bold [&_li]:leading-relaxed [&_p]:leading-relaxed [&_p]:text-[var(--muted)] [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_ul]:text-[var(--muted)]">
        {children}
      </div>
    </div>
  );
}
