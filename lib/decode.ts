import { BrowserMultiFormatReader } from "@zxing/browser";
import {
  BarcodeFormat,
  DecodeHintType,
  ResultMetadataType,
  type Result,
} from "@zxing/library";
import type { ScanResult } from "./store";

/**
 * Decodificación 100% en el cliente con ZXing (sin WASM remoto ni CDN:
 * funciona sin conexión tras la primera visita).
 */

export const SUPPORTED_FORMATS: BarcodeFormat[] = [
  BarcodeFormat.QR_CODE,
  BarcodeFormat.DATA_MATRIX,
  BarcodeFormat.AZTEC,
  BarcodeFormat.PDF_417,
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
  BarcodeFormat.CODE_93,
  BarcodeFormat.ITF,
  BarcodeFormat.CODABAR,
  BarcodeFormat.RSS_14,
  BarcodeFormat.RSS_EXPANDED,
];

export const FORMAT_LABELS: Record<string, string> = {
  QR_CODE: "QR",
  DATA_MATRIX: "DataMatrix",
  AZTEC: "Aztec",
  PDF_417: "PDF417",
  EAN_13: "EAN-13",
  EAN_8: "EAN-8",
  UPC_A: "UPC-A",
  UPC_E: "UPC-E",
  CODE_128: "Code 128",
  CODE_39: "Code 39",
  CODE_93: "Code 93",
  ITF: "ITF",
  CODABAR: "Codabar",
  RSS_14: "RSS-14",
  RSS_EXPANDED: "RSS Expanded",
  MAXICODE: "MaxiCode",
};

export function formatLabel(format: string): string {
  return FORMAT_LABELS[format] ?? format;
}

export function createReader(tryHarder = false): BrowserMultiFormatReader {
  const hints = new Map<DecodeHintType, unknown>();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, SUPPORTED_FORMATS);
  if (tryHarder) hints.set(DecodeHintType.TRY_HARDER, true);
  // delayBetweenScanAttempts bajo = reacción rápida sin saturar la CPU.
  return new BrowserMultiFormatReader(hints, {
    delayBetweenScanAttempts: 120,
    delayBetweenScanSuccess: 600,
  });
}

export function resultToScanResult(result: Result, source: ScanResult["source"]): ScanResult {
  let rawHex: string | undefined;
  try {
    const raw = result.getRawBytes();
    if (raw && raw.length > 0) {
      rawHex = Array.from(raw)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join(" ");
    }
  } catch {
    rawHex = undefined;
  }
  let errorCorrectionLevel: string | undefined;
  try {
    const meta = result.getResultMetadata();
    const ec = meta?.get(ResultMetadataType.ERROR_CORRECTION_LEVEL);
    if (ec !== undefined && ec !== null) errorCorrectionLevel = String(ec);
  } catch {
    errorCorrectionLevel = undefined;
  }
  return {
    text: result.getText(),
    format: BarcodeFormat[result.getBarcodeFormat()] ?? String(result.getBarcodeFormat()),
    rawHex,
    errorCorrectionLevel,
    scannedAt: Date.now(),
    source,
  };
}

function scaledCanvas(source: HTMLCanvasElement, scale: number, padRatio = 0): HTMLCanvasElement {
  const pad = Math.round(Math.max(source.width, source.height) * padRatio);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale)) + pad * 2;
  canvas.height = Math.max(1, Math.round(source.height * scale)) + pad * 2;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return source;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);
  return canvas;
}

/**
 * Intenta decodificar un canvas; null si no hay código legible.
 * ZXing puede fallar con QR sintéticos perfectamente nítidos a ciertas
 * escalas exactas (capturas de pantalla, PDF vectoriales), así que si el
 * primer intento falla se reintenta a varias escalas con suavizado y con
 * un borde blanco extra (por si el código viene recortado sin zona de silencio).
 */
export function decodeCanvas(canvas: HTMLCanvasElement): Result | null {
  const reader = createReader(true);
  const attempts: HTMLCanvasElement[] = [canvas];
  const maxSide = Math.max(canvas.width, canvas.height);
  for (const scale of [0.9, 0.75, 0.56, 0.34]) {
    if (maxSide * scale >= 140) attempts.push(scaledCanvas(canvas, scale));
  }
  if (maxSide < 500) attempts.push(scaledCanvas(canvas, 2));
  attempts.push(scaledCanvas(canvas, 0.75, 0.08));
  for (const attempt of attempts) {
    try {
      return reader.decodeFromCanvas(attempt);
    } catch {
      /* siguiente escala */
    }
  }
  return null;
}

async function fileToCanvas(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  // Limitar el lado mayor: suficiente para decodificar y rápido en móvil.
  const maxSide = 2400;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas no disponible.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

/** Decodifica una imagen subida. Prueba también invertida (códigos claros sobre oscuro). */
export async function decodeImageFile(file: File): Promise<Result | null> {
  const canvas = await fileToCanvas(file);
  const direct = decodeCanvas(canvas);
  if (direct) return direct;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255 - data[i];
    data[i + 1] = 255 - data[i + 1];
    data[i + 2] = 255 - data[i + 2];
  }
  ctx.putImageData(image, 0, 0);
  return decodeCanvas(canvas);
}

export const PDF_MAX_PAGES = 20;

/**
 * Busca un código en un PDF renderizando sus páginas en el cliente
 * (pdfjs-dist, worker local). Se detiene en la primera página con código.
 */
export async function decodePdfFile(
  file: File,
  onProgress?: (page: number, total: number) => void,
): Promise<Result | null> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  const data = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data }).promise;
  try {
    const total = Math.min(doc.numPages, PDF_MAX_PAGES);
    for (let pageNum = 1; pageNum <= total; pageNum++) {
      onProgress?.(pageNum, total);
      const page = await doc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) continue;
      await page.render({ canvasContext: ctx, viewport }).promise;
      const result = decodeCanvas(canvas);
      if (result) return result;
    }
    return null;
  } finally {
    await doc.destroy();
  }
}
