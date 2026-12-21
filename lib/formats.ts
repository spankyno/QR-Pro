/** Nombres legibles; separado de decode.ts para no arrastrar ZXing al paquete inicial. */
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
