/**
 * Análisis del contenido decodificado de un código.
 * Funciones puras: no tocan el DOM ni la red. Cubiertas por tests.
 */

export type ContentType =
  | "url"
  | "wifi"
  | "vcard"
  | "email"
  | "phone"
  | "sms"
  | "event"
  | "geo"
  | "text"
  | "blocked";

export interface WifiInfo {
  ssid: string;
  password: string;
  security: string;
  hidden: boolean;
}

export interface VCardInfo {
  name?: string;
  org?: string;
  title?: string;
  phones: string[];
  emails: string[];
  urls: string[];
  address?: string;
}

export interface EventInfo {
  summary?: string;
  start?: string;
  end?: string;
  location?: string;
  description?: string;
}

export interface GeoInfo {
  lat: number;
  lng: number;
  query?: string;
}

export interface Analysis {
  type: ContentType;
  /** Etiqueta legible en español. */
  label: string;
  /** Texto original completo, tal cual se decodificó. */
  raw: string;
  /** URL segura para abrir, si procede. Nunca esquemas peligrosos. */
  openUrl?: string;
  /** Avisos de seguridad para mostrar antes de abrir nada. */
  warnings: string[];
  wifi?: WifiInfo;
  vcard?: VCardInfo;
  event?: EventInfo;
  geo?: GeoInfo;
  email?: { to: string; subject?: string; body?: string };
  phone?: string;
  sms?: { to: string; body?: string };
  url?: { protocol: string; host: string };
}

const DANGEROUS_SCHEMES = ["javascript:", "data:", "vbscript:", "file:", "blob:", "about:"];

// Acortadores conocidos: el destino real no se ve en el código.
const SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly",
  "cutt.ly", "rebrand.ly", "shorturl.at", "rb.gy", "tiny.cc", "s.id",
]);

function unescapeWifi(value: string): string {
  return value.replace(/\\(.)/g, "$1");
}

function parseWifi(raw: string): WifiInfo {
  const body = raw.slice(5); // tras "WIFI:"
  const fields: Record<string, string> = {};
  // Campos separados por ; respetando escapes \;
  let current = "";
  const parts: string[] = [];
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "\\" && i + 1 < body.length) {
      current += ch + body[i + 1];
      i++;
    } else if (ch === ";") {
      parts.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  for (const part of parts) {
    const idx = part.indexOf(":");
    if (idx > 0) fields[part.slice(0, idx).toUpperCase()] = unescapeWifi(part.slice(idx + 1));
  }
  return {
    ssid: fields.S ?? "",
    password: fields.P ?? "",
    security: fields.T ?? "nopass",
    hidden: (fields.H ?? "").toLowerCase() === "true",
  };
}

function unfoldLines(raw: string): string[] {
  return raw.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "").split(/\r?\n/);
}

function parseVCard(raw: string): VCardInfo {
  const info: VCardInfo = { phones: [], emails: [], urls: [] };
  for (const line of unfoldLines(raw)) {
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).split(";")[0].toUpperCase();
    const rawValue = line.slice(idx + 1);
    const unescape = (v: string) =>
      v.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\").trim();
    const value = unescape(rawValue);
    if (!value) continue;
    if (key === "FN") info.name = value;
    // ORG puede llevar componentes separados por ; sin escapar (empresa;departamento)
    else if (key === "ORG") info.org = rawValue.split(/(?<!\\);/).map(unescape).filter(Boolean).join(" · ");
    else if (key === "TITLE") info.title = value;
    else if (key === "TEL") info.phones.push(value);
    else if (key === "EMAIL") info.emails.push(value);
    else if (key === "URL") info.urls.push(value);
    else if (key === "ADR") info.address = rawValue.split(/(?<!\\);/).map(unescape).filter(Boolean).join(", ");
    else if (key === "N" && !info.name) {
      const [family, given] = value.split(";");
      info.name = [given, family].filter(Boolean).join(" ").trim() || undefined;
    }
  }
  return info;
}

function parseEvent(raw: string): EventInfo {
  const info: EventInfo = {};
  for (const line of unfoldLines(raw)) {
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).split(";")[0].toUpperCase();
    const value = line.slice(idx + 1).replace(/\\n/gi, "\n").replace(/\\,/g, ",").trim();
    if (key === "SUMMARY") info.summary = value;
    else if (key === "DTSTART") info.start = formatIcsDate(value);
    else if (key === "DTEND") info.end = formatIcsDate(value);
    else if (key === "LOCATION") info.location = value;
    else if (key === "DESCRIPTION") info.description = value;
  }
  return info;
}

/** 20261224T180000Z / 20261224 -> texto legible en español. */
export function formatIcsDate(value: string): string {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/);
  if (!m) return value;
  const [, y, mo, d, h, mi, , z] = m;
  if (h === undefined) return `${d}/${mo}/${y}`;
  if (z) {
    const date = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi));
    return date.toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" });
  }
  return `${d}/${mo}/${y} ${h}:${mi}`;
}

function urlWarnings(u: URL, raw: string): string[] {
  const warnings: string[] = [];
  if (u.protocol === "http:") {
    warnings.push("Enlace HTTP sin cifrar: la conexión no es segura. No introduzcas contraseñas ni datos bancarios.");
  }
  if (u.hostname.includes("xn--")) {
    warnings.push("El dominio usa punycode (xn--…): puede imitar visualmente a otro sitio conocido. Revisa bien el nombre.");
  }
  if (SHORTENERS.has(u.hostname.toLowerCase())) {
    warnings.push("Es un enlace acortado: el destino real no se ve en el código. Ábrelo solo si confías en quien te lo dio.");
  }
  if (raw.length > 220) {
    warnings.push("La URL es muy larga y puede esconder parámetros de seguimiento o redirecciones.");
  }
  if (u.username || u.password) {
    warnings.push("La URL lleva credenciales incrustadas (usuario@…), un truco habitual de suplantación.");
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname)) {
    warnings.push("El destino es una dirección IP en lugar de un nombre de dominio.");
  }
  return warnings;
}

export function analyzeContent(rawInput: string): Analysis {
  const raw = rawInput ?? "";
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();

  for (const scheme of DANGEROUS_SCHEMES) {
    if (lower.startsWith(scheme)) {
      return {
        type: "blocked",
        label: "Contenido bloqueado por seguridad",
        raw,
        warnings: [
          `Este código contiene un esquema «${scheme}» que puede ejecutar código o abrir archivos locales. QR Pro no lo abrirá.`,
        ],
      };
    }
  }

  if (lower.startsWith("wifi:")) {
    return { type: "wifi", label: "Red Wi-Fi", raw, warnings: [], wifi: parseWifi(trimmed) };
  }

  if (lower.startsWith("begin:vcard")) {
    return { type: "vcard", label: "Contacto (vCard)", raw, warnings: [], vcard: parseVCard(trimmed) };
  }

  if (lower.startsWith("begin:vevent") || lower.startsWith("begin:vcalendar")) {
    return { type: "event", label: "Evento de calendario", raw, warnings: [], event: parseEvent(trimmed) };
  }

  if (lower.startsWith("mailto:")) {
    try {
      const u = new URL(trimmed);
      return {
        type: "email",
        label: "Correo electrónico",
        raw,
        warnings: [],
        openUrl: trimmed,
        email: {
          to: decodeURIComponent(u.pathname),
          subject: u.searchParams.get("subject") ?? undefined,
          body: u.searchParams.get("body") ?? undefined,
        },
      };
    } catch {
      /* sigue como texto */
    }
  }

  if (lower.startsWith("matmsg:")) {
    const to = trimmed.match(/TO:([^;]*)/i)?.[1] ?? "";
    const subject = trimmed.match(/SUB:([^;]*)/i)?.[1];
    const body = trimmed.match(/BODY:([^;]*)/i)?.[1];
    const params = new URLSearchParams();
    if (subject) params.set("subject", subject);
    if (body) params.set("body", body);
    const qs = params.toString();
    return {
      type: "email", label: "Correo electrónico", raw, warnings: [],
      openUrl: `mailto:${to}${qs ? `?${qs}` : ""}`,
      email: { to, subject, body },
    };
  }

  if (lower.startsWith("tel:")) {
    const phone = trimmed.slice(4).trim();
    return { type: "phone", label: "Teléfono", raw, warnings: [], openUrl: `tel:${phone}`, phone };
  }

  if (lower.startsWith("sms:") || lower.startsWith("smsto:")) {
    const rest = trimmed.replace(/^smsto:/i, "").replace(/^sms:/i, "");
    const [toPart, ...bodyParts] = rest.split(":");
    let to = toPart.trim();
    let body = bodyParts.join(":").trim() || undefined;
    if (to.includes("?")) {
      const [num, qs] = to.split("?");
      to = num;
      body = new URLSearchParams(qs).get("body") ?? body;
    }
    return {
      type: "sms", label: "Mensaje SMS", raw, warnings: [],
      openUrl: `sms:${to}${body ? `?&body=${encodeURIComponent(body)}` : ""}`,
      sms: { to, body },
    };
  }

  if (lower.startsWith("geo:")) {
    const m = trimmed.match(/^geo:(-?[\d.]+),(-?[\d.]+)(?:\?q=(.*))?/i);
    if (m) {
      const lat = parseFloat(m[1]);
      const lng = parseFloat(m[2]);
      const query = m[3] ? decodeURIComponent(m[3]) : undefined;
      return {
        type: "geo", label: "Ubicación", raw, warnings: [],
        openUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
        geo: { lat, lng, query },
      };
    }
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const u = new URL(trimmed);
      return {
        type: "url",
        label: "Enlace web",
        raw,
        warnings: urlWarnings(u, trimmed),
        openUrl: trimmed,
        url: { protocol: u.protocol.replace(":", "").toUpperCase(), host: u.hostname },
      };
    } catch {
      /* sigue como texto */
    }
  }

  // Correo suelto sin esquema
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return {
      type: "email", label: "Correo electrónico", raw, warnings: [],
      openUrl: `mailto:${trimmed}`, email: { to: trimmed },
    };
  }

  // Dominio suelto tipo www.ejemplo.com (sin abrir automáticamente: solo como acción)
  if (/^www\.[^\s]+\.[a-z]{2,}(\/\S*)?$/i.test(trimmed)) {
    try {
      const u = new URL(`https://${trimmed}`);
      return {
        type: "url", label: "Enlace web", raw,
        warnings: ["El código no incluye el protocolo; se abrirá como HTTPS.", ...urlWarnings(u, trimmed)],
        openUrl: `https://${trimmed}`,
        url: { protocol: "HTTPS", host: u.hostname },
      };
    } catch {
      /* texto */
    }
  }

  return { type: "text", label: "Texto", raw, warnings: [] };
}

export const TYPE_LABELS: Record<ContentType, string> = {
  url: "Enlace",
  wifi: "Wi-Fi",
  vcard: "Contacto",
  email: "Correo",
  phone: "Teléfono",
  sms: "SMS",
  event: "Evento",
  geo: "Ubicación",
  text: "Texto",
  blocked: "Bloqueado",
};
