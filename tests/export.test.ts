import { describe, expect, it } from "vitest";
import { buildCsv, buildJson, parseImportedJson, type ScanRecord } from "@/lib/export";

const records: ScanRecord[] = [
  {
    id: 1, text: 'https://ejemplo.com/?a="b";c', format: "QR_CODE", type: "url",
    createdAt: new Date("2026-12-19T10:00:00").getTime(), favorite: true,
    folder: "Trabajo", tags: ["web", "prueba"], note: "Nota; con punto y coma", source: "camara",
  },
  {
    id: 2, text: "Hola", format: "QR_CODE", type: "text",
    createdAt: new Date("2026-12-19T11:00:00").getTime(), favorite: false,
    folder: "", tags: [], note: "", source: "archivo",
  },
];

describe("exportación", () => {
  it("CSV para Excel español: BOM, separador ; y comillas escapadas", () => {
    const csv = buildCsv(records);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Fecha";"Tipo";"Formato";"Contenido"');
    expect(csv).toContain('""b""');
    expect(csv).toContain('"Sí"');
    expect(csv.split("\r\n")).toHaveLength(3);
  });

  it("JSON exportado se puede reimportar sin ids", () => {
    const imported = parseImportedJson(buildJson(records));
    expect(imported).toHaveLength(2);
    expect(imported[0].text).toBe(records[0].text);
    expect(imported[0]).not.toHaveProperty("id");
    expect(imported[0].favorite).toBe(true);
  });

  it("importación descarta entradas inválidas y rechaza basura", () => {
    expect(parseImportedJson('{"escaneos":[{"text":"ok"},42,{"sin":"texto"}]}')).toHaveLength(1);
    expect(() => parseImportedJson('{"otra":1}')).toThrow();
  });
});
