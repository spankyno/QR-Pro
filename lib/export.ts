/** Exportación del historial. Funciones puras, cubiertas por tests. */

import { TYPE_LABELS } from "./analyze";

export interface ScanRecord {
  id?: number;
  text: string;
  format: string;
  type: string;
  createdAt: number;
  favorite: boolean;
  folder: string;
  tags: string[];
  note: string;
  source: "camara" | "archivo" | "manual" | "portapapeles";
}

function csvCell(value: string): string {
  // Separador ; y comillas dobles: Excel en español lo abre sin asistente.
  // Evita que Excel interprete el contenido de un QR como fórmula.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** CSV con BOM y separador ; para Excel en español. */
export function buildCsv(records: ScanRecord[]): string {
  const header = ["Fecha", "Tipo", "Formato", "Contenido", "Favorito", "Carpeta", "Etiquetas", "Nota", "Origen"];
  const lines = [header.map(csvCell).join(";")];
  for (const r of records) {
    const fecha = new Date(r.createdAt).toLocaleString("es-ES");
    lines.push(
      [
        fecha,
        r.type,
        r.format,
        r.text,
        r.favorite ? "Sí" : "No",
        r.folder,
        r.tags.join(", "),
        r.note,
        r.source,
      ]
        .map((v) => csvCell(String(v ?? "")))
        .join(";"),
    );
  }
  return "﻿" + lines.join("\r\n");
}

export function buildJson(records: ScanRecord[]): string {
  return JSON.stringify(
    { app: "QR Pro", version: 1, exportado: new Date().toISOString(), escaneos: records },
    null,
    2,
  );
}

const MAX_IMPORT = 10_000;

/** Valida un JSON importado y devuelve registros seguros (sin id). */
export function parseImportedJson(content: string): Omit<ScanRecord, "id">[] {
  const data: unknown = JSON.parse(content);
  const list: unknown = Array.isArray(data)
    ? data
    : (data as { escaneos?: unknown })?.escaneos;
  if (!Array.isArray(list)) throw new Error("El archivo no contiene una lista de escaneos.");
  const out: Omit<ScanRecord, "id">[] = [];
  if (list.length > MAX_IMPORT) throw new Error("Demasiados registros.");
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    if (typeof r.text !== "string" || !r.text) continue;
    out.push({
      text: r.text,
      format: typeof r.format === "string" && /^[A-Z0-9_]{1,30}$/.test(r.format) ? r.format : "QR_CODE",
      type: typeof r.type === "string" && Object.hasOwn(TYPE_LABELS, r.type) ? r.type : "text",
      createdAt: typeof r.createdAt === "number" && r.createdAt > 0 && r.createdAt <= 8.64e15 ? r.createdAt : Date.now(),
      favorite: r.favorite === true,
      folder: typeof r.folder === "string" ? r.folder : "",
      tags: Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === "string") : [],
      note: typeof r.note === "string" ? r.note : "",
      source:
        r.source === "archivo" || r.source === "manual" || r.source === "portapapeles"
          ? r.source
          : "camara",
    });
  }
  return out;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(content: string, filename: string, mime = "text/plain;charset=utf-8"): void {
  downloadBlob(new Blob([content], { type: mime }), filename);
}
