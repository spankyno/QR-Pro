"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle, CalendarPlus, Check, Copy, Download, ExternalLink, Eye, EyeOff,
  FileText, Link2, Lock, Mail, MapPin, MessageSquare, Phone, QrCode, Share2,
  ShieldAlert, Star, UserPlus, Wifi,
} from "lucide-react";
import { analyzeContent } from "@/lib/analyze";
import { formatLabel } from "@/lib/formats";
import { downloadText } from "@/lib/export";
import { wrapIcs } from "@/lib/payloads";
import { getScan, saveScan, updateScan } from "@/lib/db";
import { useAppStore, type ScanResult } from "@/lib/store";
import { copyText, formatDateTime } from "@/lib/utils";
import { Badge, Button, Card } from "./ui/ui";

const TYPE_ICONS: Record<string, typeof Link2> = {
  url: Link2, wifi: Wifi, vcard: UserPlus, email: Mail, phone: Phone,
  sms: MessageSquare, event: CalendarPlus, geo: MapPin, text: FileText, blocked: ShieldAlert,
};

export function ResultPanel({ result }: { result: ScanResult }) {
  const analysis = useMemo(() => analyzeContent(result.text), [result.text]);
  const showToast = useAppStore((s) => s.showToast);
  const setView = useAppStore((s) => s.setView);
  const setGeneratorSeed = useAppStore((s) => s.setGeneratorSeed);
  const bumpHistory = useAppStore((s) => s.bumpHistory);
  const [inspect, setInspect] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [favorite, setFavorite] = useState(false);
  const setSavedId = useAppStore((s) => s.setSavedId);
  const savedId = result.savedId;
  const saving = useRef(false);
  const [copied, setCopied] = useState(false);
  const Icon = TYPE_ICONS[analysis.type] ?? FileText;

  useEffect(() => {
    if (!savedId) return;
    getScan(savedId)
      .then((record) => setFavorite(Boolean(record?.favorite)))
      .catch(() => {});
  }, [savedId]);

  const doCopy = async (text: string, message = "Copiado al portapapeles") => {
    if (await copyText(text)) {
      showToast(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } else {
      showToast("No se pudo copiar automáticamente");
    }
  };

  const doShare = async () => {
    const shareData: ShareData = { title: "Código escaneado con QR Pro", text: result.text };
    if (analysis.openUrl && analysis.type === "url") shareData.url = analysis.openUrl;
    try {
      if (navigator.share) await navigator.share(shareData);
      else await doCopy(result.text, "Compartir no está disponible: contenido copiado");
    } catch {
      /* el usuario canceló */
    }
  };

  const ensureSaved = async (fav: boolean): Promise<void> => {
    // Si el registro se borró del historial, se vuelve a crear.
    if (savedId && (await updateScan(savedId, { favorite: fav }))) return;
    const id = await saveScan({
      text: result.text,
      format: result.format,
      type: analysis.type,
      createdAt: result.scannedAt,
      favorite: fav,
      folder: "",
      tags: [],
      note: "",
      source: result.source,
    });
    setSavedId(id);
  };

  const persist = async (fav: boolean, message: string) => {
    if (saving.current) return;
    saving.current = true;
    try {
      await ensureSaved(fav);
      setFavorite(fav);
      bumpHistory();
      showToast(message);
    } catch {
      showToast("No se pudo guardar (almacenamiento local no disponible)");
    } finally {
      saving.current = false;
    }
  };

  const toggleFavorite = () => persist(!favorite, favorite ? "Quitado de favoritos" : "Guardado en favoritos");
  const saveToHistory = () => persist(favorite, "Guardado en el historial local");

  const generateFromThis = () => {
    setGeneratorSeed(result.text);
    setView("generar");
    window.history.replaceState(null, "", "/?vista=generar");
  };

  const openLabel =
    analysis.type === "url" ? "Abrir enlace"
    : analysis.type === "email" ? "Escribir correo"
    : analysis.type === "phone" ? "Llamar"
    : analysis.type === "sms" ? "Enviar SMS"
    : analysis.type === "geo" ? "Ver en el mapa"
    : "Abrir";

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <Card className="overflow-hidden">
        <div className="border-b border-[var(--border)] bg-[var(--accent-soft)] px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent)] text-white">
              <Icon size={19} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold leading-tight">{analysis.label}</h2>
              <p className="text-xs text-[var(--muted)]">
                {formatLabel(result.format)} · {formatDateTime(result.scannedAt)}
              </p>
            </div>
            <Badge>{formatLabel(result.format)}</Badge>
          </div>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-6">
          {/* Preview de seguridad: contenido completo SIEMPRE antes de abrir nada */}
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              <Eye size={13} aria-hidden /> Contenido completo del código
            </p>
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 font-mono text-sm leading-relaxed">
              {result.text}
            </pre>
            <p className="mt-1.5 text-xs text-[var(--muted)]">
              QR Pro nunca abre nada automáticamente. Revisa el contenido y decide tú.
            </p>
          </div>

          {analysis.warnings.length > 0 && (
            <div
              role="alert"
              className="space-y-1.5 rounded-2xl border border-[var(--warning-border)] bg-[var(--warning-bg)] p-4 text-sm text-[var(--warning-text)]"
            >
              {analysis.warnings.map((w) => (
                <p key={w} className="flex gap-2">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
                  <span>{w}</span>
                </p>
              ))}
            </div>
          )}

          {analysis.url && (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-[var(--surface-muted)] p-3">
                <dt className="text-xs text-[var(--muted)]">Protocolo</dt>
                <dd className="flex items-center gap-1 font-semibold">
                  {analysis.url.protocol === "HTTPS" && <Lock size={13} aria-hidden />}
                  {analysis.url.protocol}
                </dd>
              </div>
              <div className="rounded-2xl bg-[var(--surface-muted)] p-3">
                <dt className="text-xs text-[var(--muted)]">Dominio</dt>
                <dd className="break-all font-semibold">{analysis.url.host}</dd>
              </div>
            </dl>
          )}

          {analysis.wifi && (
            <dl className="space-y-2 rounded-2xl bg-[var(--surface-muted)] p-4 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Red (SSID)</dt><dd className="font-semibold">{analysis.wifi.ssid || "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Seguridad</dt><dd className="font-semibold">{analysis.wifi.security}</dd></div>
              {analysis.wifi.password && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[var(--muted)]">Contraseña</dt>
                  <dd className="flex items-center gap-1 font-mono font-semibold">
                    {showPassword ? analysis.wifi.password : "••••••••"}
                    <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <EyeOff size={15} aria-hidden /> : <Eye size={15} aria-hidden />}
                    </Button>
                  </dd>
                </div>
              )}
              {analysis.wifi.hidden && <p className="text-xs text-[var(--muted)]">Red oculta.</p>}
              <p className="text-xs text-[var(--muted)]">
                Por seguridad, el navegador no puede conectarte a la Wi-Fi directamente: copia la contraseña y conéctate desde los ajustes de tu dispositivo.
              </p>
            </dl>
          )}

          {analysis.vcard && (
            <dl className="space-y-1.5 rounded-2xl bg-[var(--surface-muted)] p-4 text-sm">
              {analysis.vcard.name && <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Nombre</dt><dd className="font-semibold">{analysis.vcard.name}</dd></div>}
              {analysis.vcard.org && <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Organización</dt><dd className="font-semibold">{analysis.vcard.org}</dd></div>}
              {analysis.vcard.title && <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Cargo</dt><dd className="font-semibold">{analysis.vcard.title}</dd></div>}
              {analysis.vcard.phones.map((p) => (
                <div key={p} className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Teléfono</dt><dd className="font-semibold">{p}</dd></div>
              ))}
              {analysis.vcard.emails.map((e) => (
                <div key={e} className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Correo</dt><dd className="break-all font-semibold">{e}</dd></div>
              ))}
              {analysis.vcard.address && <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Dirección</dt><dd className="font-semibold">{analysis.vcard.address}</dd></div>}
            </dl>
          )}

          {analysis.event && (
            <dl className="space-y-1.5 rounded-2xl bg-[var(--surface-muted)] p-4 text-sm">
              {analysis.event.summary && <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Evento</dt><dd className="font-semibold">{analysis.event.summary}</dd></div>}
              {analysis.event.start && <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Inicio</dt><dd className="font-semibold">{analysis.event.start}</dd></div>}
              {analysis.event.end && <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Fin</dt><dd className="font-semibold">{analysis.event.end}</dd></div>}
              {analysis.event.location && <div className="flex justify-between gap-3"><dt className="text-[var(--muted)]">Lugar</dt><dd className="font-semibold">{analysis.event.location}</dd></div>}
            </dl>
          )}

          {analysis.geo && (
            <p className="rounded-2xl bg-[var(--surface-muted)] p-4 text-sm">
              Coordenadas: <strong>{analysis.geo.lat}, {analysis.geo.lng}</strong>
              {analysis.geo.query && <> · {analysis.geo.query}</>}
            </p>
          )}

          {analysis.email && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 break-all rounded-2xl bg-[var(--surface-muted)] p-4 text-sm">
              <dt className="text-[var(--muted)]">Para</dt><dd className="font-semibold">{analysis.email.to}</dd>
              {analysis.email.subject && <><dt className="text-[var(--muted)]">Asunto</dt><dd>{analysis.email.subject}</dd></>}
              {analysis.email.body && <><dt className="text-[var(--muted)]">Mensaje</dt><dd>{analysis.email.body}</dd></>}
            </dl>
          )}

          {/* Acciones */}
          <div className="flex flex-wrap gap-2">
            {analysis.openUrl && analysis.type !== "blocked" && (
              <a
                href={analysis.openUrl}
                target={analysis.type === "url" || analysis.type === "geo" ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-base font-semibold text-white shadow-soft transition-colors hover:bg-[var(--accent-hover)]"
              >
                <ExternalLink size={18} aria-hidden /> {openLabel}
              </a>
            )}
            <Button size="lg" variant="secondary" onClick={() => doCopy(result.text)}>
              {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} Copiar
            </Button>
            <Button size="lg" variant="secondary" onClick={doShare}>
              <Share2 size={18} aria-hidden /> Compartir
            </Button>
            <Button size="lg" variant="secondary" onClick={toggleFavorite} aria-pressed={favorite}>
              <Star size={18} aria-hidden fill={favorite ? "currentColor" : "none"} className={favorite ? "text-amber-500" : ""} />
              {favorite ? "Favorito" : "Favorito"}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {analysis.wifi?.password && (
              <Button variant="outline" onClick={() => doCopy(analysis.wifi!.password, "Contraseña Wi-Fi copiada")}>
                <Wifi size={16} aria-hidden /> Copiar contraseña Wi-Fi
              </Button>
            )}
            {analysis.type === "vcard" && (
              <Button variant="outline" onClick={() => downloadText(result.text, "contacto.vcf", "text/vcard;charset=utf-8")}>
                <Download size={16} aria-hidden /> Descargar .vcf
              </Button>
            )}
            {analysis.type === "event" && (
              <Button variant="outline" onClick={() => downloadText(wrapIcs(result.text), "evento.ics", "text/calendar;charset=utf-8")}>
                <Download size={16} aria-hidden /> Descargar .ics
              </Button>
            )}
            <Button variant="outline" onClick={() => downloadText(result.text, "codigo-qr.txt")}>
              <Download size={16} aria-hidden /> Descargar .txt
            </Button>
            <Button variant="outline" onClick={saveToHistory}>
              <Check size={16} aria-hidden /> Guardar en historial
            </Button>
            <Button variant="outline" onClick={generateFromThis}>
              <QrCode size={16} aria-hidden /> Generar QR desde este contenido
            </Button>
            <Button variant="ghost" onClick={() => setInspect(!inspect)} aria-expanded={inspect}>
              <Eye size={16} aria-hidden /> {inspect ? "Ocultar inspección" : "Inspección"}
            </Button>
          </div>

          {inspect && (
            <div className="space-y-2 rounded-2xl border border-dashed border-[var(--border)] p-4 text-sm">
              <h3 className="font-semibold">Modo inspección</h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                <dt className="text-[var(--muted)]">Formato</dt><dd className="font-mono">{result.format}</dd>
                <dt className="text-[var(--muted)]">Tipo detectado</dt><dd>{analysis.label}</dd>
                <dt className="text-[var(--muted)]">Longitud</dt><dd>{result.text.length} caracteres · {new Blob([result.text]).size} bytes UTF-8</dd>
                <dt className="text-[var(--muted)]">Escaneado</dt><dd>{formatDateTime(result.scannedAt)}</dd>
                <dt className="text-[var(--muted)]">Origen</dt><dd>{result.source === "camara" ? "Cámara" : result.source === "archivo" ? "Archivo" : result.source === "portapapeles" ? "Portapapeles" : "Manual"}</dd>
                <dt className="text-[var(--muted)]">Nivel de corrección</dt>
                <dd>{result.errorCorrectionLevel ?? "No disponible en este código"}</dd>
                <dt className="text-[var(--muted)]">Versión del QR</dt>
                <dd>No disponible: el decodificador no la expone</dd>
              </dl>
              <div>
                <p className="mb-1 text-[var(--muted)]">Bytes crudos (hexadecimal)</p>
                {result.rawHex ? (
                  <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-[var(--surface-muted)] p-3 font-mono text-xs">{result.rawHex}</pre>
                ) : (
                  <p className="text-xs text-[var(--muted)]">El decodificador no facilitó bytes crudos para este código.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>
    </motion.div>
  );
}
