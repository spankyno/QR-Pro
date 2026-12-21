"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle, CalendarPlus, Download, ImagePlus, Link2, Mail, MapPin,
  MessageSquare, Phone, QrCode, Sparkles, Trash2, Type, UserPlus, Wifi, X,
} from "lucide-react";
import {
  buildEmail, buildEvent, buildGeo, buildPhone, buildSms, buildVCard, buildWifi,
  GENERATOR_LABELS, normalizeUrl, type GeneratorType,
} from "@/lib/payloads";
import {
  buildQrSvg, DEFAULT_STYLE, hasLowContrast, svgToPngBlob,
  type ErrorLevel, type EyeShape, type ModuleShape, type QrStyle,
} from "@/lib/qr-render";
import { deleteGenerated, listGenerated, saveGenerated, type GeneratedRecord } from "@/lib/db";
import { downloadBlob, downloadText } from "@/lib/export";
import { useAppStore } from "@/lib/store";
import { cn, formatDateTime } from "@/lib/utils";
import { Button, Card, Input, Label, Select, Switch, Textarea } from "./ui/ui";

const TYPE_ICONS: Record<GeneratorType, typeof Type> = {
  text: Type, url: Link2, wifi: Wifi, vcard: UserPlus, email: Mail,
  sms: MessageSquare, phone: Phone, event: CalendarPlus, geo: MapPin,
};

const PRESETS: Array<{ name: string; fg: string; bg: string; gradientTo: string }> = [
  { name: "Violeta", fg: "#17122e", bg: "#ffffff", gradientTo: "#6d5cff" },
  { name: "Menta", fg: "#06382c", bg: "#ffffff", gradientTo: "#2dd4a7" },
  { name: "Océano", fg: "#0b2a4a", bg: "#ffffff", gradientTo: "#0ea5e9" },
  { name: "Coral", fg: "#4a1020", bg: "#fff7f5", gradientTo: "#fb7185" },
  { name: "Clásico", fg: "#000000", bg: "#ffffff", gradientTo: "#444444" },
];

type Fields = Record<string, string>;

const EMPTY_FIELDS: Fields = {
  text: "", url: "", wifiSsid: "", wifiPassword: "", wifiSecurity: "WPA",
  name: "", org: "", title: "", vPhone: "", vEmail: "", vUrl: "", address: "",
  emailTo: "", emailSubject: "", emailBody: "", smsTo: "", smsBody: "",
  phone: "", eventSummary: "", eventStart: "", eventEnd: "", eventLocation: "", eventDescription: "",
  lat: "", lng: "", geoLabel: "",
};

function buildPayload(type: GeneratorType, f: Fields, wifiHidden: boolean): string {
  switch (type) {
    case "text": return f.text;
    case "url": return normalizeUrl(f.url);
    case "wifi": return f.wifiSsid ? buildWifi(f.wifiSsid, f.wifiPassword, f.wifiSecurity, wifiHidden) : "";
    case "vcard": return f.name ? buildVCard({ name: f.name, org: f.org, title: f.title, phone: f.vPhone, email: f.vEmail, url: f.vUrl, address: f.address }) : "";
    case "email": return f.emailTo ? buildEmail(f.emailTo, f.emailSubject, f.emailBody) : "";
    case "sms": return f.smsTo ? buildSms(f.smsTo, f.smsBody) : "";
    case "phone": return f.phone ? buildPhone(f.phone) : "";
    case "event": return f.eventSummary ? buildEvent({ summary: f.eventSummary, start: f.eventStart, end: f.eventEnd, location: f.eventLocation, description: f.eventDescription }) : "";
    case "geo": return f.lat && f.lng ? buildGeo(f.lat, f.lng, f.geoLabel) : "";
  }
}

/** Conserva lo escrito al cambiar de sección (solo en memoria). */
const draft: { type: GeneratorType; fields: Fields; hidden: boolean; style: QrStyle } = {
  type: "url", fields: EMPTY_FIELDS, hidden: false, style: DEFAULT_STYLE,
};

function validate(type: GeneratorType, f: Fields): string {
  if (type === "event" && f.eventStart && f.eventEnd && f.eventEnd <= f.eventStart) {
    return "El fin del evento debe ser posterior al inicio.";
  }
  if (type === "geo" && f.lat && f.lng) {
    const ok = (v: string, max: number) => /^-?\d+(\.\d+)?$/.test(v.trim()) && Math.abs(Number(v)) <= max;
    if (!ok(f.lat, 90) || !ok(f.lng, 180)) return "Revisa las coordenadas: latitud entre -90 y 90, longitud entre -180 y 180, con punto decimal.";
  }
  return "";
}

export function Generator() {
  const showToast = useAppStore((s) => s.showToast);
  const generatorSeed = useAppStore((s) => s.generatorSeed);
  const setGeneratorSeed = useAppStore((s) => s.setGeneratorSeed);

  const [type, setType] = useState<GeneratorType>(draft.type);
  const [fields, setFields] = useState<Fields>(draft.fields);
  const [wifiHidden, setWifiHidden] = useState(draft.hidden);
  const [style, setStyle] = useState<QrStyle>(draft.style);
  const [pngSize, setPngSize] = useState(1024);
  const [history, setHistory] = useState<GeneratedRecord[]>([]);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const setField = (key: string, value: string) => setFields((f) => ({ ...f, [key]: value }));
  const setStylePart = (part: Partial<QrStyle>) => setStyle((s) => ({ ...s, ...part }));

  useEffect(() => {
    Object.assign(draft, { type, fields, hidden: wifiHidden, style });
  }, [type, fields, wifiHidden, style]);

  useEffect(() => {
    if (generatorSeed) {
      setType("text");
      setFields((f) => ({ ...f, text: generatorSeed }));
      setGeneratorSeed(null);
      showToast("Contenido cargado en el generador");
    }
  }, [generatorSeed, setGeneratorSeed, showToast]);

  const refreshHistory = useCallback(async () => {
    try {
      setHistory(await listGenerated());
    } catch {
      setHistory([]);
    }
  }, []);

  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  const invalid = validate(type, fields);
  const payload = useMemo(
    () => (invalid ? "" : buildPayload(type, fields, wifiHidden)),
    [invalid, type, fields, wifiHidden],
  );

  const { svg, error } = useMemo(() => {
    if (!payload) return { svg: "", error: "" };
    try {
      return { svg: buildQrSvg(payload, style), error: "" };
    } catch {
      return {
        svg: "",
        error: `El contenido es demasiado largo para el nivel de corrección ${style.errorLevel}. Acórtalo o elige un nivel menor (L admite más datos).`,
      };
    }
  }, [payload, style]);

  const onLogo = async (file: File) => {
    try {
      const bitmap = await createImageBitmap(file);
      const max = 256;
      const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      setStylePart({ logoDataUrl: canvas.toDataURL("image/png"), errorLevel: "H" });
      showToast("Logo añadido (corrección subida a H para que siga leyéndose)");
    } catch {
      showToast("No se pudo leer esa imagen como logo");
    }
  };

  const downloadPng = async () => {
    if (!svg) return;
    try {
      downloadBlob(await svgToPngBlob(svg, pngSize), `qr-pro-${pngSize}px.png`);
      showToast(`PNG de ${pngSize}×${pngSize} descargado`);
    } catch {
      showToast("No se pudo generar el PNG");
    }
  };

  const saveToHistory = async () => {
    if (!payload) return;
    try {
      await saveGenerated({
        payload, type, label: payload.slice(0, 80), style, createdAt: Date.now(),
      });
      await refreshHistory();
      showToast("QR guardado en tu historial de generados");
    } catch {
      showToast("No se pudo guardar (almacenamiento local no disponible)");
    }
  };

  const reuse = (record: GeneratedRecord) => {
    setType("text");
    setFields((f) => ({ ...f, text: record.payload }));
    setStyle(record.style);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const field = (key: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <Label htmlFor={`gen-${key}`}>{label}</Label>
      <Input id={`gen-${key}`} value={fields[key]} onChange={(e) => setField(key, e.target.value)} {...props} />
    </div>
  );

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Sparkles size={20} className="text-[var(--accent)]" aria-hidden />
          <h2 className="text-lg font-bold">Generador de QR</h2>
        </div>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Todo desbloqueado y gratis: personalización, logo, degradados y exportación en alta resolución.
        </p>

        <div className="mt-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Tipo de QR">
          {(Object.keys(GENERATOR_LABELS) as GeneratorType[]).map((t) => {
            const Icon = TYPE_ICONS[t];
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={type === t}
                onClick={() => setType(t)}
                className={cn(
                  "flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium transition-colors",
                  type === t
                    ? "bg-[var(--accent)] text-white shadow-soft"
                    : "bg-[var(--surface-muted)] text-[var(--muted)] hover:text-[var(--text)]",
                )}
              >
                <Icon size={15} aria-hidden /> {GENERATOR_LABELS[t]}
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            {type === "text" && (
              <div>
                <Label htmlFor="gen-text">Texto</Label>
                <Textarea id="gen-text" value={fields.text} onChange={(e) => setField("text", e.target.value)} placeholder="Escribe el texto del código…" />
              </div>
            )}
            {type === "url" && field("url", "Dirección web (URL)", { placeholder: "https://ejemplo.com", inputMode: "url", autoComplete: "url" })}
            {type === "wifi" && (
              <>
                {field("wifiSsid", "Nombre de la red (SSID)", { placeholder: "MiWiFi" })}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="gen-wifiSecurity">Seguridad</Label>
                    <Select id="gen-wifiSecurity" value={fields.wifiSecurity} onChange={(e) => setField("wifiSecurity", e.target.value)}>
                      <option value="WPA">WPA / WPA2 / WPA3</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">Sin contraseña</option>
                    </Select>
                  </div>
                  {fields.wifiSecurity !== "nopass" && field("wifiPassword", "Contraseña", { type: "text", autoComplete: "off" })}
                </div>
                <Switch checked={wifiHidden} onChange={setWifiHidden} label="Red oculta" />
              </>
            )}
            {type === "vcard" && (
              <div className="grid gap-4 sm:grid-cols-2">
                {field("name", "Nombre completo *", { autoComplete: "name" })}
                {field("org", "Organización")}
                {field("title", "Cargo")}
                {field("vPhone", "Teléfono", { type: "tel", autoComplete: "tel" })}
                {field("vEmail", "Correo", { type: "email", autoComplete: "email" })}
                {field("vUrl", "Web", { inputMode: "url" })}
                <div className="sm:col-span-2">{field("address", "Dirección")}</div>
              </div>
            )}
            {type === "email" && (
              <>
                {field("emailTo", "Para", { type: "email", placeholder: "nombre@ejemplo.com" })}
                {field("emailSubject", "Asunto")}
                <div>
                  <Label htmlFor="gen-emailBody">Mensaje</Label>
                  <Textarea id="gen-emailBody" value={fields.emailBody} onChange={(e) => setField("emailBody", e.target.value)} />
                </div>
              </>
            )}
            {type === "sms" && (
              <>
                {field("smsTo", "Número", { type: "tel", placeholder: "+34 600 000 000" })}
                <div>
                  <Label htmlFor="gen-smsBody">Mensaje</Label>
                  <Textarea id="gen-smsBody" value={fields.smsBody} onChange={(e) => setField("smsBody", e.target.value)} />
                </div>
              </>
            )}
            {type === "phone" && field("phone", "Número de teléfono", { type: "tel", placeholder: "+34 600 000 000" })}
            {type === "event" && (
              <>
                {field("eventSummary", "Título del evento *")}
                <div className="grid gap-4 sm:grid-cols-2">
                  {field("eventStart", "Inicio", { type: "datetime-local" })}
                  {field("eventEnd", "Fin", { type: "datetime-local" })}
                </div>
                {field("eventLocation", "Lugar")}
                <div>
                  <Label htmlFor="gen-eventDescription">Descripción</Label>
                  <Textarea id="gen-eventDescription" value={fields.eventDescription} onChange={(e) => setField("eventDescription", e.target.value)} />
                </div>
              </>
            )}
            {type === "geo" && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  {field("lat", "Latitud", { inputMode: "decimal", placeholder: "42.3409" })}
                  {field("lng", "Longitud", { inputMode: "decimal", placeholder: "-3.6997" })}
                </div>
                {field("geoLabel", "Etiqueta (opcional)", { placeholder: "Burgos" })}
                <p className="text-xs text-[var(--muted)]">
                  Consejo: en Google Maps u OpenStreetMap, mantén pulsado un punto para copiar sus coordenadas.
                </p>
              </>
            )}

            {/* Personalización */}
            <div className="space-y-4 rounded-3xl bg-[var(--surface-muted)] p-4">
              <h3 className="text-sm font-bold">Personalización</h3>
              <div className="flex flex-wrap gap-2" aria-label="Paletas de color">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setStylePart({ fg: preset.fg, bg: preset.bg, gradientTo: preset.gradientTo })}
                    className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1.5 pl-1.5 pr-3 text-xs font-medium"
                  >
                    <span
                      className="h-5 w-5 rounded-full border border-black/10"
                      style={{ background: `linear-gradient(135deg, ${preset.fg}, ${preset.gradientTo})` }}
                      aria-hidden
                    />
                    {preset.name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <Label htmlFor="gen-fg">Módulos</Label>
                  <input id="gen-fg" type="color" value={style.fg} onChange={(e) => setStylePart({ fg: e.target.value })} className="h-11 w-full" />
                </div>
                <div>
                  <Label htmlFor="gen-bg">Fondo</Label>
                  <input id="gen-bg" type="color" value={style.bg} onChange={(e) => setStylePart({ bg: e.target.value })} className="h-11 w-full" />
                </div>
                <div>
                  <Label htmlFor="gen-gradientTo">Degradado a</Label>
                  <input id="gen-gradientTo" type="color" value={style.gradientTo} onChange={(e) => setStylePart({ gradientTo: e.target.value })} className="h-11 w-full" disabled={!style.gradient} />
                </div>
                <div>
                  <Label htmlFor="gen-error">Corrección</Label>
                  <Select id="gen-error" value={style.errorLevel} onChange={(e) => setStylePart({ errorLevel: e.target.value as ErrorLevel })}>
                    <option value="L">L · más datos</option>
                    <option value="M">M · equilibrado</option>
                    <option value="Q">Q · resistente</option>
                    <option value="H">H · para logo</option>
                  </Select>
                </div>
              </div>
              <Switch checked={style.gradient} onChange={(v) => setStylePart({ gradient: v })} label="Degradado en los módulos" />
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="gen-modules">Forma de los módulos</Label>
                  <Select id="gen-modules" value={style.moduleShape} onChange={(e) => setStylePart({ moduleShape: e.target.value as ModuleShape })}>
                    <option value="square">Cuadrados</option>
                    <option value="rounded">Redondeados</option>
                    <option value="dots">Puntos</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="gen-eyes">Forma de los ojos</Label>
                  <Select id="gen-eyes" value={style.eyeShape} onChange={(e) => setStylePart({ eyeShape: e.target.value as EyeShape })}>
                    <option value="square">Cuadrados</option>
                    <option value="rounded">Redondeados</option>
                    <option value="circle">Círculos</option>
                  </Select>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" onClick={() => logoInputRef.current?.click()}>
                  <ImagePlus size={16} aria-hidden /> {style.logoDataUrl ? "Cambiar logo" : "Añadir logo"}
                </Button>
                {style.logoDataUrl && (
                  <Button variant="ghost" onClick={() => setStylePart({ logoDataUrl: undefined })}>
                    <X size={16} aria-hidden /> Quitar logo
                  </Button>
                )}
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  aria-label="Subir logo para el centro del QR"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void onLogo(file);
                    e.target.value = "";
                  }}
                />
                <span className="text-xs text-[var(--muted)]">El logo se procesa en tu dispositivo.</span>
              </div>
              <p className="text-xs text-[var(--muted)]">
                Consejo de lectura: mantén buen contraste entre módulos y fondo. Si imprimes muy pequeño,
                usa módulos cuadrados y nivel M o superior, y prueba el código antes de imprimir en serie.
              </p>
            </div>
          </div>

          {/* Vista previa y exportación */}
          <div className="space-y-4">
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
              {svg ? (
                <div
                  className="mx-auto aspect-square w-full max-w-72 overflow-hidden rounded-2xl shadow-soft [&>svg]:h-full [&>svg]:w-full"
                  role="img"
                  aria-label={`Vista previa del código QR: ${payload.slice(0, 80)}`}
                  dangerouslySetInnerHTML={{ __html: svg }}
                />
              ) : (
                <div className="mx-auto flex aspect-square w-full max-w-72 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--surface)] px-6 text-center">
                  <QrCode size={36} className="text-[var(--muted)]" aria-hidden />
                  <p className="text-sm text-[var(--muted)]">
                    {invalid || error || "Completa los campos y tu QR aparecerá aquí al instante."}
                  </p>
                </div>
              )}
              {payload && (
                <p className="mt-3 break-all text-center font-mono text-[11px] leading-relaxed text-[var(--muted)]">
                  {payload.length > 140 ? `${payload.slice(0, 140)}…` : payload}
                  <span className="mt-1 block font-sans">{payload.length} caracteres</span>
                </p>
              )}
              {svg && hasLowContrast(style) && (
                <p role="alert" className="mt-2 flex gap-1.5 text-xs text-[var(--warning-text)]">
                  <AlertTriangle size={14} className="shrink-0" aria-hidden />
                  Poco contraste o colores invertidos: algunos lectores no podrán leerlo.
                </p>
              )}
              {payload.length > 800 && !error && (
                <p className="mt-2 flex gap-1.5 text-xs text-[var(--warning-text)]">
                  <AlertTriangle size={14} className="shrink-0" aria-hidden />
                  Código muy denso: necesitará imprimirse grande y con buena luz para leerse bien.
                </p>
              )}
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Label htmlFor="gen-png-size">Tamaño PNG</Label>
                <Select id="gen-png-size" value={pngSize} onChange={(e) => setPngSize(Number(e.target.value))}>
                  <option value={512}>512 × 512</option>
                  <option value={1024}>1024 × 1024</option>
                  <option value={2048}>2048 × 2048</option>
                  <option value={4096}>4096 × 4096</option>
                </Select>
              </div>
              <Button size="lg" onClick={downloadPng} disabled={!svg}>
                <Download size={18} aria-hidden /> PNG
              </Button>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" disabled={!svg} onClick={() => downloadText(svg, "qr-pro.svg", "image/svg+xml;charset=utf-8")}>
                <Download size={16} aria-hidden /> SVG vectorial
              </Button>
              <Button variant="secondary" className="flex-1" disabled={!payload} onClick={saveToHistory}>
                Guardar en generados
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {history.length > 0 && (
        <Card className="p-5 sm:p-6">
          <h3 className="text-base font-bold">Tus QR generados</h3>
          <p className="mt-0.5 text-sm text-[var(--muted)]">Guardados solo en este dispositivo.</p>
          <ul className="mt-4 divide-y divide-[var(--border)]">
            {history.map((record) => (
              <li key={record.id} className="flex items-center gap-3 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <QrCode size={18} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{record.label}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {GENERATOR_LABELS[record.type as GeneratorType] ?? record.type} · {formatDateTime(record.createdAt)}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => reuse(record)}>Reutilizar</Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Eliminar QR generado"
                  onClick={async () => {
                    if (record.id) await deleteGenerated(record.id);
                    await refreshHistory();
                    showToast("QR generado eliminado");
                  }}
                >
                  <Trash2 size={16} aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
