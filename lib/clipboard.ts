/**
 * Clasificación pura del contenido del portapapeles para el botón
 * «Pegar del portapapeles». Solo se lee tras el gesto del usuario y
 * nada sale del dispositivo.
 */

export interface ClipboardItemLike {
  types: readonly string[];
}

export type ClipboardContent =
  | { kind: "imagen"; mime: string }
  | { kind: "pdf"; mime: "application/pdf" }
  | { kind: "texto"; mime: "text/plain" }
  | { kind: "vacio" }
  | { kind: "no-soportado"; types: string[] };

/**
 * Prioridad: imagen > PDF > texto. Una captura con QR debe decodificarse
 * aunque el portapapeles traiga también el texto o el HTML de la página.
 */
export function classifyClipboardItems(items: readonly ClipboardItemLike[]): ClipboardContent {
  const allTypes = items.flatMap((item) => [...item.types]);
  if (allTypes.length === 0) return { kind: "vacio" };

  const image = allTypes.find((type) => type.startsWith("image/"));
  if (image) return { kind: "imagen", mime: image };
  if (allTypes.includes("application/pdf")) return { kind: "pdf", mime: "application/pdf" };
  if (allTypes.includes("text/plain")) return { kind: "texto", mime: "text/plain" };
  return { kind: "no-soportado", types: allTypes };
}

export const CLIPBOARD_EMPTY_MESSAGE =
  "El portapapeles está vacío o no contiene una imagen, un PDF ni texto. Copia primero una captura con el código o el contenido y vuelve a intentarlo.";

export const CLIPBOARD_UNSUPPORTED_CONTENT_MESSAGE =
  "El portapapeles no contiene una imagen, un PDF ni texto aprovechable. Copia la captura del código o súbela como archivo.";

export const CLIPBOARD_UNSUPPORTED_BROWSER_MESSAGE =
  "Este navegador no permite leer el portapapeles con un botón. Prueba a pegar la captura con Ctrl+V o sube la imagen o el PDF como archivo.";

/** Mensaje en español para los errores de navigator.clipboard.read(). */
export function clipboardErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Has denegado el permiso de portapapeles. Actívalo en los ajustes del navegador para esta página o pega la captura con Ctrl+V.";
  }
  if (name === "NotFoundError") return CLIPBOARD_EMPTY_MESSAGE;
  return "No se pudo leer el portapapeles. Prueba a pegar la captura con Ctrl+V o sube la imagen o el PDF como archivo.";
}
