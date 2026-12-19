import { describe, expect, it } from "vitest";
import {
  BarcodeFormat, BinaryBitmap, DecodeHintType, HybridBinarizer,
  MultiFormatReader, RGBLuminanceSource,
} from "@zxing/library";
import { buildQrSvg, createMatrix, DEFAULT_STYLE } from "@/lib/qr-render";

/**
 * Prueba del núcleo: se genera un QR real (matriz de módulos), se rasteriza
 * a píxeles con zona de silencio y se decodifica con la misma librería ZXing
 * que usa el escáner. El texto recuperado debe coincidir exactamente.
 */
function decodeMatrix(payload: string, errorLevel: "L" | "M" | "Q" | "H" = "M"): string {
  const { size, modules } = createMatrix(payload, errorLevel);
  const quiet = 4;
  const scale = 8;
  const total = (size + quiet * 2) * scale;
  const pixels = new Uint8ClampedArray(total * total).fill(255);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!modules[y][x]) continue;
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const px = (x + quiet) * scale + dx;
          const py = (y + quiet) * scale + dy;
          pixels[py * total + px] = 0;
        }
      }
    }
  }
  const source = new RGBLuminanceSource(pixels, total, total);
  const bitmap = new BinaryBitmap(new HybridBinarizer(source));
  const reader = new MultiFormatReader();
  const hints = new Map<DecodeHintType, unknown>();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE]);
  hints.set(DecodeHintType.TRY_HARDER, true);
  reader.setHints(hints);
  return reader.decode(bitmap).getText();
}

describe("generar y decodificar un QR real", () => {
  it("recupera una URL exacta", () => {
    expect(decodeMatrix("https://aitorhub.vercel.app/")).toBe("https://aitorhub.vercel.app/");
  });

  it("recupera texto con acentos y símbolos", () => {
    const text = "QR Pro — ¡funciona! áéíóú ñ €";
    expect(decodeMatrix(text)).toBe(text);
  });

  it("recupera un payload Wi-Fi con nivel H (el que permite logo)", () => {
    const payload = "WIFI:T:WPA;S:MiRed;P:clave-segura;;";
    expect(decodeMatrix(payload, "H")).toBe(payload);
  });

  it("el SVG incluye zona de silencio, degradado y logo", () => {
    const svg = buildQrSvg("https://ejemplo.com", {
      ...DEFAULT_STYLE, gradient: true, eyeShape: "rounded", moduleShape: "dots",
      logoDataUrl: "data:image/png;base64,iVBORw0KGgo=",
    });
    expect(svg).toContain("linearGradient");
    expect(svg).toContain("<image");
    expect(svg).toContain('viewBox="0 0 ');
  });

  it("un QR nítido a escala exacta se lee tras reescalar con suavizado (estrategia de decodeCanvas)", () => {
    // ZXing puede fallar con QR sintéticos perfectamente nítidos a ciertas
    // escalas (p. ej. 12 px/módulo); decodeCanvas reintenta a varias escalas.
    const payload = "https://aitorhub.vercel.app/";
    const { size, modules } = createMatrix(payload, "M");
    const quiet = 4;
    const scale = 12;
    const total = (size + quiet * 2) * scale;
    const pixels = new Uint8ClampedArray(total * total).fill(255);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!modules[y][x]) continue;
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            pixels[((y + quiet) * scale + dy) * total + (x + quiet) * scale + dx] = 0;
          }
        }
      }
    }
    const dest = Math.round(total * 0.75);
    const ratio = total / dest;
    const resized = new Uint8ClampedArray(dest * dest);
    for (let y = 0; y < dest; y++) {
      for (let x = 0; x < dest; x++) {
        const sx = (x + 0.5) * ratio - 0.5;
        const sy = (y + 0.5) * ratio - 0.5;
        const x0 = Math.max(0, Math.floor(sx));
        const y0 = Math.max(0, Math.floor(sy));
        const x1 = Math.min(total - 1, x0 + 1);
        const y1 = Math.min(total - 1, y0 + 1);
        const fx = sx - x0;
        const fy = sy - y0;
        resized[y * dest + x] =
          pixels[y0 * total + x0] * (1 - fx) * (1 - fy) +
          pixels[y0 * total + x1] * fx * (1 - fy) +
          pixels[y1 * total + x0] * (1 - fx) * fy +
          pixels[y1 * total + x1] * fx * fy;
      }
    }
    const source = new RGBLuminanceSource(resized, dest, dest);
    const bitmap = new BinaryBitmap(new HybridBinarizer(source));
    const reader = new MultiFormatReader();
    const hints = new Map<DecodeHintType, unknown>();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE]);
    hints.set(DecodeHintType.TRY_HARDER, true);
    reader.setHints(hints);
    expect(reader.decode(bitmap).getText()).toBe(payload);
  });

  it("un payload demasiado largo lanza error claro", () => {
    expect(() => createMatrix("x".repeat(5000), "H")).toThrow();
  });
});
