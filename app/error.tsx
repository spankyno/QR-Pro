"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Algo ha fallado</h1>
      <p className="mt-2 text-[var(--muted)]">Tu historial sigue guardado en este dispositivo.</p>
      <button type="button" onClick={reset} className="mt-5 rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white">
        Reintentar
      </button>
    </div>
  );
}
