/**
 * Construcción de payloads para el generador de QR.
 * Funciones puras con los escapes correctos de cada formato. Cubiertas por tests.
 */

export type GeneratorType =
  | "text" | "url" | "wifi" | "vcard" | "email" | "sms" | "phone" | "event" | "geo";

export const GENERATOR_LABELS: Record<GeneratorType, string> = {
  text: "Texto",
  url: "URL",
  wifi: "Wi-Fi",
  vcard: "Contacto",
  email: "Correo",
  sms: "SMS",
  phone: "Teléfono",
  event: "Evento",
  geo: "Ubicación",
};

/** Escape de valores Wi-Fi: \ ; , " : deben ir precedidos de \ */
export function escapeWifi(value: string): string {
  return value.replace(/([\\;,":])/g, "\\$1");
}

export function buildWifi(ssid: string, password: string, security: string, hidden: boolean): string {
  const sec = security === "nopass" ? "nopass" : security;
  let payload = `WIFI:T:${sec};S:${escapeWifi(ssid)};`;
  if (sec !== "nopass" && password) payload += `P:${escapeWifi(password)};`;
  if (hidden) payload += "H:true;";
  return payload + ";";
}

/** Escape de texto vCard/iCalendar: \ , ; y saltos de línea. */
export function escapeVCard(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export interface VCardFields {
  name: string;
  org?: string;
  title?: string;
  phone?: string;
  email?: string;
  url?: string;
  address?: string;
}

export function buildVCard(f: VCardFields): string {
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${escapeVCard(f.name)}`];
  const parts = f.name.trim().split(/\s+/);
  const family = parts.length > 1 ? parts[parts.length - 1] : "";
  const given = parts.length > 1 ? parts.slice(0, -1).join(" ") : f.name;
  lines.push(`N:${escapeVCard(family)};${escapeVCard(given)};;;`);
  if (f.org) lines.push(`ORG:${escapeVCard(f.org)}`);
  if (f.title) lines.push(`TITLE:${escapeVCard(f.title)}`);
  if (f.phone) lines.push(`TEL;TYPE=CELL:${f.phone.trim()}`);
  if (f.email) lines.push(`EMAIL:${f.email.trim()}`);
  if (f.url) lines.push(`URL:${f.url.trim()}`);
  if (f.address) lines.push(`ADR:;;${escapeVCard(f.address)};;;;`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

export function buildEmail(to: string, subject: string, body: string): string {
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);
  const qs = params.toString();
  return `mailto:${to.trim()}${qs ? `?${qs}` : ""}`;
}

export function buildSms(to: string, body: string): string {
  return body ? `sms:${to.trim()}?&body=${encodeURIComponent(body)}` : `sms:${to.trim()}`;
}

export function buildPhone(phone: string): string {
  return `tel:${phone.replace(/[\s()-]/g, "")}`;
}

export function buildGeo(lat: string, lng: string, label: string): string {
  const base = `geo:${lat.trim()},${lng.trim()}`;
  return label.trim() ? `${base}?q=${encodeURIComponent(label.trim())}` : base;
}

/** datetime-local (2026-12-24T18:00) -> formato iCalendar UTC. */
export function toIcsDateTime(local: string): string {
  const date = new Date(local);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

export interface EventFields {
  summary: string;
  start: string; // datetime-local
  end: string;
  location?: string;
  description?: string;
}

export function buildEvent(f: EventFields): string {
  const lines = ["BEGIN:VEVENT", `SUMMARY:${escapeVCard(f.summary)}`];
  const start = toIcsDateTime(f.start);
  const end = toIcsDateTime(f.end);
  if (start) lines.push(`DTSTART:${start}`);
  if (end) lines.push(`DTEND:${end}`);
  if (f.location) lines.push(`LOCATION:${escapeVCard(f.location)}`);
  if (f.description) lines.push(`DESCRIPTION:${escapeVCard(f.description)}`);
  lines.push("END:VEVENT");
  return lines.join("\r\n");
}

/** Envuelve un VEVENT en un VCALENDAR válido para descargar como .ics. */
export function wrapIcs(raw: string): string {
  if (/BEGIN:VCALENDAR/i.test(raw)) return raw;
  const stamp = toIcsDateTime(new Date().toISOString());
  const body = raw
    .replace(/BEGIN:VEVENT/i, `BEGIN:VEVENT\r\nUID:qr-pro-${Date.now()}@local\r\nDTSTAMP:${stamp}`);
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//QR Pro//ES\r\n${body}\r\nEND:VCALENDAR`;
}

export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  // «dominio:8080» es un puerto, no un esquema.
  const hasPort = /^[^\/:?#]+:\d+([\/?#]|$)/.test(trimmed) && !/^(tel|sms|smsto):/i.test(trimmed);
  if (!hasPort && /^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}
