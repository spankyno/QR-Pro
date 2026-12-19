import { describe, expect, it } from "vitest";
import { analyzeContent } from "@/lib/analyze";

describe("analyzeContent", () => {
  it("detecta URL https y extrae protocolo y dominio", () => {
    const a = analyzeContent("https://ejemplo.com/ruta?x=1");
    expect(a.type).toBe("url");
    expect(a.openUrl).toBe("https://ejemplo.com/ruta?x=1");
    expect(a.url).toEqual({ protocol: "HTTPS", host: "ejemplo.com" });
    expect(a.warnings).toHaveLength(0);
  });

  it("avisa de HTTP sin cifrar", () => {
    const a = analyzeContent("http://ejemplo.com");
    expect(a.warnings.some((w) => w.includes("sin cifrar"))).toBe(true);
  });

  it("avisa de punycode y de acortadores", () => {
    expect(analyzeContent("https://xn--ejemplo-2ya.com").warnings.some((w) => w.includes("punycode"))).toBe(true);
    expect(analyzeContent("https://bit.ly/abc").warnings.some((w) => w.includes("acortado"))).toBe(true);
  });

  it("bloquea esquemas peligrosos y no ofrece abrirlos", () => {
    for (const payload of ["javascript:alert(1)", "data:text/html;base64,SGVsbG8=", "vbscript:x", "file:///etc/passwd"]) {
      const a = analyzeContent(payload);
      expect(a.type).toBe("blocked");
      expect(a.openUrl).toBeUndefined();
    }
  });

  it("parsea Wi-Fi con escapes", () => {
    const a = analyzeContent("WIFI:T:WPA;S:Mi\\;Red;P:cla\\:ve;;");
    expect(a.type).toBe("wifi");
    expect(a.wifi?.ssid).toBe("Mi;Red");
    expect(a.wifi?.password).toBe("cla:ve");
    expect(a.wifi?.security).toBe("WPA");
  });

  it("parsea vCard", () => {
    const a = analyzeContent(
      "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Ana Ejemplo\r\nORG:Empresa\r\nTEL:+34600111222\r\nEMAIL:ana@ejemplo.com\r\nEND:VCARD",
    );
    expect(a.type).toBe("vcard");
    expect(a.vcard?.name).toBe("Ana Ejemplo");
    expect(a.vcard?.phones).toEqual(["+34600111222"]);
    expect(a.vcard?.emails).toEqual(["ana@ejemplo.com"]);
  });

  it("parsea mailto con asunto y cuerpo", () => {
    const a = analyzeContent("mailto:ana@ejemplo.com?subject=Hola&body=Texto");
    expect(a.type).toBe("email");
    expect(a.email).toEqual({ to: "ana@ejemplo.com", subject: "Hola", body: "Texto" });
    expect(a.openUrl).toContain("mailto:");
  });

  it("parsea tel, sms y geo", () => {
    expect(analyzeContent("tel:+34600111222").type).toBe("phone");
    const sms = analyzeContent("smsto:+34600111222:Hola");
    expect(sms.type).toBe("sms");
    expect(sms.sms).toEqual({ to: "+34600111222", body: "Hola" });
    const geo = analyzeContent("geo:42.34,-3.70?q=Burgos");
    expect(geo.type).toBe("geo");
    expect(geo.geo?.lat).toBeCloseTo(42.34);
    expect(geo.openUrl).toContain("openstreetmap.org");
  });

  it("parsea evento", () => {
    const a = analyzeContent(
      "BEGIN:VEVENT\r\nSUMMARY:Cena\r\nDTSTART:20261224T180000Z\r\nLOCATION:Casa\r\nEND:VEVENT",
    );
    expect(a.type).toBe("event");
    expect(a.event?.summary).toBe("Cena");
    expect(a.event?.location).toBe("Casa");
    expect(a.event?.start).toBeTruthy();
  });

  it("texto plano y correo suelto", () => {
    expect(analyzeContent("Hola mundo").type).toBe("text");
    expect(analyzeContent("ana@ejemplo.com").type).toBe("email");
    expect(analyzeContent("www.ejemplo.com").openUrl).toBe("https://www.ejemplo.com");
  });
});
