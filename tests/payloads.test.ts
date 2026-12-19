import { describe, expect, it } from "vitest";
import {
  buildEmail, buildEvent, buildGeo, buildPhone, buildSms, buildVCard, buildWifi, normalizeUrl, wrapIcs,
} from "@/lib/payloads";
import { analyzeContent } from "@/lib/analyze";

describe("payloads del generador", () => {
  it("Wi-Fi escapa ; : , \" y barra, y se puede reanalizar", () => {
    const payload = buildWifi('Red;con:raros,"x"', "p;a:s\\s", "WPA", true);
    const a = analyzeContent(payload);
    expect(a.type).toBe("wifi");
    expect(a.wifi?.ssid).toBe('Red;con:raros,"x"');
    expect(a.wifi?.password).toBe("p;a:s\\s");
    expect(a.wifi?.hidden).toBe(true);
  });

  it("Wi-Fi abierta no lleva contraseña", () => {
    expect(buildWifi("Abierta", "secreto", "nopass", false)).toBe("WIFI:T:nopass;S:Abierta;;");
  });

  it("vCard escapa comas y punto y coma y se reanaliza", () => {
    const payload = buildVCard({
      name: "Ana Ejemplo", org: "Empresa, S.A.; Norte", phone: "+34600111222",
      email: "ana@ejemplo.com", address: "Calle Mayor, 1; Burgos",
    });
    expect(payload).toContain("ORG:Empresa\\, S.A.\\; Norte");
    const a = analyzeContent(payload);
    expect(a.vcard?.name).toBe("Ana Ejemplo");
    expect(a.vcard?.org).toContain("Empresa, S.A.; Norte");
  });

  it("email, sms, teléfono y geo", () => {
    expect(buildEmail("a@b.com", "Hola tú", "Cuerpo")).toContain("mailto:a@b.com?subject=Hola+t%C3%BA");
    expect(buildSms("+34600", "Hola")).toBe("sms:+34600?&body=Hola");
    expect(buildPhone("+34 600-111 222")).toBe("tel:+34600111222");
    expect(buildGeo("42.34", "-3.70", "Burgos")).toBe("geo:42.34,-3.70?q=Burgos");
  });

  it("evento en UTC y envoltura .ics", () => {
    const payload = buildEvent({ summary: "Cena; familiar", start: "2026-12-24T18:00", end: "2026-12-24T20:00", location: "Casa" });
    expect(payload).toContain("SUMMARY:Cena\\; familiar");
    expect(payload).toMatch(/DTSTART:\d{8}T\d{6}Z/);
    const ics = wrapIcs(payload);
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics).toContain("UID:");
    expect(analyzeContent(payload).type).toBe("event");
  });

  it("normalizeUrl añade https solo si falta esquema", () => {
    expect(normalizeUrl("ejemplo.com")).toBe("https://ejemplo.com");
    expect(normalizeUrl("http://ejemplo.com")).toBe("http://ejemplo.com");
    expect(normalizeUrl("  ")).toBe("");
  });
});
