import QRCode from "qrcode";

/**
 * Render propio del QR desde la matriz de módulos (librería `qrcode` solo
 * calcula la matriz). Permite formas, degradados y logo, y exportar SVG
 * vectorial real. Zona de silencio completa de 4 módulos, sin recortes.
 */

export type ModuleShape = "square" | "rounded" | "dots";
export type EyeShape = "square" | "rounded" | "circle";
export type ErrorLevel = "L" | "M" | "Q" | "H";

export interface QrStyle {
  fg: string;
  bg: string;
  gradient: boolean;
  gradientTo: string;
  moduleShape: ModuleShape;
  eyeShape: EyeShape;
  errorLevel: ErrorLevel;
  logoDataUrl?: string;
}

export const DEFAULT_STYLE: QrStyle = {
  fg: "#17122e",
  bg: "#ffffff",
  gradient: false,
  gradientTo: "#2dd4a7",
  moduleShape: "square",
  eyeShape: "square",
  errorLevel: "M",
};

export interface QrMatrix {
  size: number;
  modules: boolean[][];
}

export function createMatrix(payload: string, errorLevel: ErrorLevel): QrMatrix {
  const qr = QRCode.create(payload, { errorCorrectionLevel: errorLevel });
  const size = qr.modules.size;
  const data = qr.modules.data;
  const modules: boolean[][] = [];
  for (let y = 0; y < size; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < size; x++) row.push(data[y * size + x] === 1);
    modules.push(row);
  }
  return { size, modules };
}

function inEye(x: number, y: number, size: number): boolean {
  const inBox = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
  return inBox(0, 0) || inBox(size - 7, 0) || inBox(0, size - 7);
}

function eyeSvg(ox: number, oy: number, shape: EyeShape, fill: string, bg: string): string {
  const q = 4; // zona de silencio
  const x = ox + q;
  const y = oy + q;
  if (shape === "circle") {
    return (
      `<circle cx="${x + 3.5}" cy="${y + 3.5}" r="3.5" fill="${fill}"/>` +
      `<circle cx="${x + 3.5}" cy="${y + 3.5}" r="2.5" fill="${bg}"/>` +
      `<circle cx="${x + 3.5}" cy="${y + 3.5}" r="1.5" fill="${fill}"/>`
    );
  }
  const r = shape === "rounded" ? 1.8 : 0;
  const r2 = shape === "rounded" ? 1.2 : 0;
  const r3 = shape === "rounded" ? 0.9 : 0;
  return (
    `<rect x="${x}" y="${y}" width="7" height="7" rx="${r}" fill="${fill}"/>` +
    `<rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="${r2}" fill="${bg}"/>` +
    `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${r3}" fill="${fill}"/>`
  );
}

/** Genera el SVG completo (con zona de silencio). Lanza si el payload no cabe. */
export function buildQrSvg(payload: string, style: QrStyle): string {
  const { size, modules } = createMatrix(payload, style.errorLevel);
  const quiet = 4;
  const total = size + quiet * 2;
  const fill = style.gradient ? "url(#qr-gradient)" : style.fg;
  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${total * 32}" height="${total * 32}" role="img" aria-label="Código QR">`,
  );
  if (style.gradient) {
    parts.push(
      `<defs><linearGradient id="qr-gradient" gradientUnits="userSpaceOnUse" x1="${quiet}" y1="${quiet}" x2="${total - quiet}" y2="${total - quiet}">` +
        `<stop offset="0" stop-color="${style.fg}"/><stop offset="1" stop-color="${style.gradientTo}"/>` +
        `</linearGradient></defs>`,
    );
  }
  parts.push(`<rect x="0" y="0" width="${total}" height="${total}" fill="${style.bg}"/>`);

  // Módulos (fuera de los ojos)
  const shapes: string[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!modules[y][x] || inEye(x, y, size)) continue;
      const px = x + quiet;
      const py = y + quiet;
      if (style.moduleShape === "dots") {
        shapes.push(`<circle cx="${px + 0.5}" cy="${py + 0.5}" r="0.42"/>`);
      } else if (style.moduleShape === "rounded") {
        shapes.push(`<rect x="${px + 0.04}" y="${py + 0.04}" width="0.92" height="0.92" rx="0.28"/>`);
      } else {
        shapes.push(`<rect x="${px}" y="${py}" width="1.02" height="1.02"/>`);
      }
    }
  }
  parts.push(`<g fill="${fill}">${shapes.join("")}</g>`);
  parts.push(eyeSvg(0, 0, style.eyeShape, fill, style.bg));
  parts.push(eyeSvg(size - 7, 0, style.eyeShape, fill, style.bg));
  parts.push(eyeSvg(0, size - 7, style.eyeShape, fill, style.bg));

  if (style.logoDataUrl) {
    const logoSize = total * 0.2;
    const pos = (total - logoSize) / 2;
    const pad = logoSize * 0.08;
    parts.push(
      `<rect x="${pos - pad}" y="${pos - pad}" width="${logoSize + pad * 2}" height="${logoSize + pad * 2}" rx="${logoSize * 0.18}" fill="${style.bg}"/>` +
        `<image href="${style.logoDataUrl}" x="${pos}" y="${pos}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet"/>`,
    );
  }
  parts.push("</svg>");
  return parts.join("");
}

/** Exporta el SVG a PNG de alta resolución dibujándolo en un canvas. */
export async function svgToPngBlob(svg: string, pixelSize: number): Promise<Blob> {
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("No se pudo renderizar el QR."));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = pixelSize;
    canvas.height = pixelSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas no disponible.");
    ctx.drawImage(img, 0, 0, pixelSize, pixelSize);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo crear el PNG."))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** True si los colores pueden dificultar la lectura (poco contraste o invertidos). */
export function hasLowContrast(style: QrStyle): boolean {
  const bg = luminance(style.bg);
  const ratio = (color: string) => (bg + 0.05) / (luminance(color) + 0.05);
  return ratio(style.fg) < 3 || (style.gradient && ratio(style.gradientTo) < 1.8);
}
