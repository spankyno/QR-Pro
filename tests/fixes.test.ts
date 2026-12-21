import { describe, expect, it } from "vitest";
import { analyzeContent } from "@/lib/analyze";
import { buildCsv } from "@/lib/export";
import { normalizeUrl } from "@/lib/payloads";

describe("regresiones", () => {
  it("no falla con geo mal formado", () => {
    expect(() => analyzeContent("geo:1,2?q=100%")).not.toThrow();
    expect(analyzeContent("geo:.,.").type).toBe("text");
  });
  it("lee el VEVENT, no la zona horaria ni la alarma", () => {
    const { event } = analyzeContent(
      "BEGIN:VCALENDAR\nBEGIN:VTIMEZONE\nDTSTART:19701025T030000\nEND:VTIMEZONE\nBEGIN:VEVENT\nDTSTART:20261224T180000\nDESCRIPTION:real\nBEGIN:VALARM\nDESCRIPTION:alarma\nEND:VALARM\nEND:VEVENT\nEND:VCALENDAR",
    );
    expect(event?.start).toBe("24/12/2026 18:00");
    expect(event?.description).toBe("real");
  });
  it("neutraliza fórmulas en CSV", () => {
    const csv = buildCsv([{ text: "=1+1", format: "QR_CODE", type: "text", createdAt: 1, favorite: false, folder: "", tags: [], note: "", source: "camara" }]);
    expect(csv).toContain("\"'=1+1\"");
  });
  it("no deja colar bcc en matmsg y conserva espacios", () => {
    expect(analyzeContent("MATMSG:TO:a@b.com?bcc=x@y.com;;").openUrl).not.toContain("?bcc");
    expect(analyzeContent("MATMSG:TO:a@b.com;SUB:Hola mundo;;").openUrl).toContain("Hola%20mundo");
  });
  it("trata dominio:puerto como URL", () => {
    expect(normalizeUrl("localhost:3000")).toBe("https://localhost:3000");
  });
});
