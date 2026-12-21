import { describe, expect, it } from "vitest";
import { classifyClipboardItems, clipboardErrorMessage } from "@/lib/clipboard";

describe("classifyClipboardItems", () => {
  it("detecta una imagen pegada (captura con QR)", () => {
    expect(classifyClipboardItems([{ types: ["image/png"] }])).toEqual({
      kind: "imagen",
      mime: "image/png",
    });
  });

  it("detecta texto pegado", () => {
    expect(classifyClipboardItems([{ types: ["text/plain"] }])).toEqual({
      kind: "texto",
      mime: "text/plain",
    });
  });

  it("detecta un PDF pegado", () => {
    expect(classifyClipboardItems([{ types: ["application/pdf"] }])).toEqual({
      kind: "pdf",
      mime: "application/pdf",
    });
  });

  it("prioriza la imagen sobre el texto si vienen ambos", () => {
    expect(
      classifyClipboardItems([{ types: ["text/plain", "text/html"] }, { types: ["image/jpeg"] }]),
    ).toEqual({ kind: "imagen", mime: "image/jpeg" });
  });

  it("prioriza el PDF sobre el texto", () => {
    expect(
      classifyClipboardItems([{ types: ["text/plain"] }, { types: ["application/pdf"] }]),
    ).toEqual({ kind: "pdf", mime: "application/pdf" });
  });

  it("portapapeles vacío", () => {
    expect(classifyClipboardItems([])).toEqual({ kind: "vacio" });
    expect(classifyClipboardItems([{ types: [] }])).toEqual({ kind: "vacio" });
  });

  it("contenido no soportado (solo HTML)", () => {
    expect(classifyClipboardItems([{ types: ["text/html"] }])).toEqual({
      kind: "no-soportado",
      types: ["text/html"],
    });
  });
});

describe("clipboardErrorMessage", () => {
  it("permiso denegado sugiere Ctrl+V", () => {
    const msg = clipboardErrorMessage(new DOMException("denied", "NotAllowedError"));
    expect(msg).toContain("permiso de portapapeles");
    expect(msg).toContain("Ctrl+V");
  });

  it("sin datos se explica como portapapeles vacío", () => {
    const msg = clipboardErrorMessage(new DOMException("empty", "NotFoundError"));
    expect(msg).toContain("vacío");
  });
});
