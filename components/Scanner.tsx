"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { IScannerControls } from "@zxing/browser";
import type { Result } from "@zxing/library";
import {
  Camera, CameraOff, ClipboardPaste, FileUp, Flashlight, FlashlightOff, Focus, ImageUp,
  Loader2, RefreshCw, ShieldCheck, SwitchCamera,
} from "lucide-react";
import { analyzeContent } from "@/lib/analyze";
import {
  classifyClipboardItems, clipboardErrorMessage, CLIPBOARD_EMPTY_MESSAGE,
  CLIPBOARD_UNSUPPORTED_BROWSER_MESSAGE, CLIPBOARD_UNSUPPORTED_CONTENT_MESSAGE,
} from "@/lib/clipboard";
import {
  createReader, decodeImageFile, decodePdfFile, PDF_MAX_PAGES, resultToScanResult,
} from "@/lib/decode";
import { saveScan } from "@/lib/db";
import { useAppStore, type ScanResult } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Badge, Button, Card, Select, Switch, Textarea } from "./ui/ui";

type Status = "idle" | "starting" | "scanning" | "error";

interface ZoomCaps { min: number; max: number; step: number; value: number }

function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Has denegado el permiso de cámara. Actívalo en los ajustes del navegador para esta página y vuelve a intentarlo. Mientras tanto, puedes subir una imagen o un PDF.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "No se ha encontrado ninguna cámara disponible en este dispositivo. Puedes subir una imagen, una captura o un PDF.";
  }
  if (name === "NotReadableError" || name === "AbortError") {
    return "La cámara está siendo usada por otra aplicación o pestaña. Ciérrala y vuelve a intentarlo.";
  }
  return "No se pudo iniciar la cámara. Comprueba el permiso del navegador o sube una imagen o un PDF.";
}

export function Scanner() {
  const autoSave = useAppStore((s) => s.autoSave);
  const setAutoSave = useAppStore((s) => s.setAutoSave);
  const continuous = useAppStore((s) => s.continuous);
  const setContinuous = useAppStore((s) => s.setContinuous);
  const setResult = useAppStore((s) => s.setResult);
  const bumpHistory = useAppStore((s) => s.bumpHistory);
  const showToast = useAppStore((s) => s.showToast);

  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [zoom, setZoom] = useState<ZoomCaps | null>(null);
  const [focusSupported, setFocusSupported] = useState(false);
  const [resolution, setResolution] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [fileBusy, setFileBusy] = useState("");
  const [pasteBusy, setPasteBusy] = useState(false);
  const [fileError, setFileError] = useState("");
  const [manualText, setManualText] = useState("");
  const [focusPoint, setFocusPoint] = useState<{ x: number; y: number } | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  /** Identifica el arranque vigente; detener la cámara lo invalida. */
  const runRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastSeenRef = useRef<Map<string, number>>(new Map());
  const stateRef = useRef({ continuous, autoSave });
  stateRef.current = { continuous, autoSave };

  const stopCamera = useCallback(() => {
    runRef.current += 1;
    controlsRef.current?.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    controlsRef.current = null;
    const video = videoRef.current;
    const stream = video?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (video) video.srcObject = null;
    setTorchOn(false);
    setStatus((s) => (s === "error" ? s : "idle"));
  }, []);

  const handleDecoded = useCallback(
    async (zxingResult: Result, source: ScanResult["source"]) => {
      const scan = resultToScanResult(zxingResult, source);
      const now = Date.now();
      if (stateRef.current.continuous && source === "camara") {
        const last = lastSeenRef.current.get(scan.text) ?? 0;
        if (now - last < 4000) return; // deduplicación temporal
        lastSeenRef.current.set(scan.text, now);
      }
      if (navigator.vibrate) navigator.vibrate(60);
      if (stateRef.current.autoSave) {
        try {
          scan.savedId = await saveScan({
            text: scan.text,
            format: scan.format,
            type: analyzeContent(scan.text).type,
            createdAt: scan.scannedAt,
            favorite: false,
            folder: "",
            tags: [],
            note: "",
            source,
          });
          bumpHistory();
        } catch {
          /* IndexedDB no disponible: el resultado se muestra igualmente */
        }
      }
      setResult(scan);
      if (source === "camara" && !stateRef.current.continuous) {
        stopCamera();
        showToast("Código detectado");
      } else if (source === "archivo" || source === "portapapeles") {
        stopCamera();
        showToast(source === "portapapeles" ? "Código detectado en el portapapeles" : "Código detectado en el archivo");
      } else {
        showToast("Código detectado (escaneo continuo)");
      }
    },
    [bumpHistory, setResult, showToast, stopCamera],
  );

  const inspectTrack = useCallback(() => {
    const video = videoRef.current;
    const stream = video?.srcObject as MediaStream | null;
    const track = stream?.getVideoTracks()[0];
    if (!track) return;
    const caps = (track.getCapabilities?.() ?? {}) as MediaTrackCapabilities & {
      torch?: boolean;
      zoom?: { min: number; max: number; step: number };
      focusMode?: string[];
      pointsOfInterest?: unknown;
    };
    const settings = track.getSettings() as MediaTrackSettings & { zoom?: number };
    setTorchSupported(Boolean(caps.torch));
    setFocusSupported(Boolean(caps.pointsOfInterest) || (caps.focusMode?.includes("single-shot") ?? false));
    if (caps.zoom && caps.zoom.max > caps.zoom.min) {
      setZoom({ ...caps.zoom, value: settings.zoom ?? caps.zoom.min });
    } else {
      setZoom(null);
    }
    if (settings.width && settings.height) setResolution(`${settings.width}×${settings.height}`);
    if (settings.deviceId) setDeviceId(settings.deviceId);
  }, []);

  const startCamera = useCallback(
    async (preferredDeviceId?: string) => {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setStatus("error");
        setErrorMsg("La cámara requiere una conexión segura (HTTPS) y un navegador moderno. Puedes subir una imagen o un PDF.");
        return;
      }
      stopCamera();
      const run = runRef.current;
      const isStale = () => run !== runRef.current;
      setStatus("starting");
      setErrorMsg("");
      setFileError("");
      const size = { width: { ideal: 1280 }, height: { ideal: 720 } };
      const video: MediaTrackConstraints = preferredDeviceId
        ? { deviceId: { exact: preferredDeviceId }, ...size }
        : { facingMode: { ideal: "environment" }, ...size };
      let stream: MediaStream | undefined;
      const release = () => stream?.getTracks().forEach((t) => t.stop());
      try {
        stream = await navigator.mediaDevices
          .getUserMedia({ video, audio: false })
          .catch((error) => {
            // Algunos navegadores rechazan facingMode: reintento simple una vez.
            if (!preferredDeviceId && error instanceof DOMException && error.name === "OverconstrainedError") {
              return navigator.mediaDevices.getUserMedia({ video: true, audio: false });
            }
            throw error;
          });
        if (isStale() || !videoRef.current) return release();
        streamRef.current = stream;
        const controls = await createReader(false).decodeFromStream(stream, videoRef.current, (result) => {
          if (result && !isStale()) void handleDecoded(result, "camara");
        });
        if (isStale()) {
          controls.stop();
          return release();
        }
        controlsRef.current = controls;
        setStatus("scanning");
        inspectTrack();
        const all = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        setDevices(all.filter((d) => d.kind === "videoinput"));
      } catch (error) {
        release();
        if (isStale()) return;
        setStatus("error");
        setErrorMsg(cameraErrorMessage(error));
      }
    },
    [handleDecoded, inspectTrack, stopCamera],
  );

  // Detener la cámara al salir de la vista.
  useEffect(() => stopCamera, [stopCamera]);

  const toggleTorch = async () => {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    const track = stream?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] });
      setTorchOn(next);
    } catch {
      showToast("La linterna no está disponible en este navegador");
      setTorchSupported(false);
    }
  };

  const applyZoom = async (value: number) => {
    setZoom((z) => (z ? { ...z, value } : z));
    const stream = videoRef.current?.srcObject as MediaStream | null;
    const track = stream?.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ zoom: value } as MediaTrackConstraintSet] });
    } catch {
      /* zoom no soportado en la práctica */
    }
  };

  const tapToFocus = async (event: React.MouseEvent<HTMLDivElement>) => {
    if (status !== "scanning") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    setFocusPoint({ x: x * 100, y: y * 100 });
    setTimeout(() => setFocusPoint(null), 900);
    if (!focusSupported) return;
    const stream = videoRef.current?.srcObject as MediaStream | null;
    const track = stream?.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({
        advanced: [
          { pointsOfInterest: [{ x, y }], focusMode: "single-shot" } as MediaTrackConstraintSet,
        ],
      });
    } catch {
      try {
        await track.applyConstraints({
          advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet],
        });
      } catch {
        /* enfoque no disponible */
      }
    }
  };

  const handleFile = useCallback(
    async (file: File, source: "archivo" | "portapapeles" = "archivo") => {
      setFileError("");
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      const isImage = file.type.startsWith("image/");
      if (!isPdf && !isImage) {
        setFileError("Formato no compatible. Sube una imagen (PNG, JPG, WebP…) o un PDF.");
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        setFileError("El archivo supera 25 MB. Prueba con una imagen o PDF más ligero.");
        return;
      }
      try {
        setFileBusy(isPdf ? "Leyendo el PDF…" : "Buscando código en la imagen…");
        const result = isPdf
          ? await decodePdfFile(file, (page, total) =>
              setFileBusy(`Buscando en el PDF: página ${page} de ${total} (máx. ${PDF_MAX_PAGES})…`),
            )
          : await decodeImageFile(file);
        if (!result) {
          setFileError(
            isPdf
              ? `No se encontró ningún código en las primeras ${PDF_MAX_PAGES} páginas del PDF. Prueba con una captura de la página.`
              : "No se encontró ningún código legible en la imagen. Prueba con más resolución, mejor luz y el código ocupando más espacio.",
          );
          return;
        }
        await handleDecoded(result, source);
      } catch {
        setFileError("No se pudo leer el archivo. Comprueba que no esté dañado o protegido con contraseña.");
      } finally {
        setFileBusy("");
      }
    },
    [handleDecoded],
  );

  // Pegar una captura o PDF desde el portapapeles (Ctrl+V)
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const file = Array.from(event.clipboardData?.files ?? []).find(
        (f) => f.type.startsWith("image/") || f.type === "application/pdf",
      );
      if (file) void handleFile(file, "portapapeles");
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFile]);

  /** Texto ya conocido (manual o pegado): misma preview de seguridad que un escaneo. */
  const analyzeText = async (rawText: string, source: "manual" | "portapapeles") => {
    const text = rawText.trim();
    if (!text) return;
    const scan: ScanResult = {
      text, format: "QR_CODE", scannedAt: Date.now(), source, savedId: undefined,
    };
    if (autoSave) {
      try {
        scan.savedId = await saveScan({
          text, format: "QR_CODE", type: analyzeContent(text).type, createdAt: scan.scannedAt,
          favorite: false, folder: "", tags: [], note: "", source,
        });
        bumpHistory();
      } catch { /* sin IndexedDB */ }
    }
    setResult(scan);
  };

  /**
   * Botón «Pegar del portapapeles»: lee solo tras el gesto del usuario.
   * Imagen/PDF se decodifican como un archivo subido; el texto pasa por la
   * misma preview de seguridad. Nada sale del dispositivo.
   */
  const pasteFromClipboard = async () => {
    setFileError("");
    if (!navigator.clipboard?.read) {
      setFileError(CLIPBOARD_UNSUPPORTED_BROWSER_MESSAGE);
      return;
    }
    setPasteBusy(true);
    try {
      const items = await navigator.clipboard.read();
      const content = classifyClipboardItems(items);
      if (content.kind === "vacio") {
        setFileError(CLIPBOARD_EMPTY_MESSAGE);
        return;
      }
      if (content.kind === "no-soportado") {
        setFileError(CLIPBOARD_UNSUPPORTED_CONTENT_MESSAGE);
        return;
      }
      const item = items.find((i) => i.types.includes(content.mime));
      if (!item) {
        setFileError(CLIPBOARD_EMPTY_MESSAGE);
        return;
      }
      const blob = await item.getType(content.mime);
      if (content.kind === "texto") {
        const text = await blob.text();
        if (!text.trim()) {
          setFileError(CLIPBOARD_EMPTY_MESSAGE);
          return;
        }
        await analyzeText(text, "portapapeles");
        return;
      }
      const ext = content.kind === "pdf" ? "pdf" : content.mime === "image/jpeg" ? "jpg" : content.mime.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "png";
      const file = new File([blob], `portapapeles.${ext}`, { type: content.mime });
      await handleFile(file, "portapapeles");
    } catch (error) {
      setFileError(clipboardErrorMessage(error));
    } finally {
      setPasteBusy(false);
    }
  };

  const analyzeManual = () => void analyzeText(manualText, "manual");

  const scanning = status === "scanning" || status === "starting";

  return (
    <Card className="overflow-hidden">
      <div
        className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[#0b0a14] sm:aspect-[16/10]"
        onClick={tapToFocus}
        role={scanning ? "button" : undefined}
        aria-label={scanning ? "Visor de cámara. Toca para enfocar." : undefined}
      >
        <video
          ref={videoRef}
          className={cn("h-full w-full object-cover", !scanning && "hidden")}
          playsInline
          muted
          aria-label="Vista previa de la cámara"
        />
        {!scanning && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#17122e] via-[#241f45] to-[#0e3a30] px-6 text-center text-white">
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 backdrop-blur">
              <Camera size={30} aria-hidden />
            </span>
            <p className="max-w-sm text-sm text-white/80">
              Apunta la cámara a un código QR, DataMatrix, Aztec, PDF417 o código de barras.
              La decodificación ocurre en tu dispositivo: ninguna imagen sale de aquí.
            </p>
            <Button size="lg" onClick={(e) => { e.stopPropagation(); void startCamera(); }} className="mt-1">
              <Camera size={19} aria-hidden /> Activar cámara
            </Button>
          </div>
        )}

        {scanning && (
          <>
            {/* Marco de detección */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
              <div className="relative h-[68%] w-[68%] max-w-sm">
                {(["left-0 top-0 border-l-4 border-t-4 rounded-tl-3xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-3xl", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-3xl", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-3xl"] as const).map((pos) => (
                  <span key={pos} className={cn("absolute h-10 w-10 border-[#2dd4a7]", pos)} />
                ))}
                {status === "scanning" && (
                  <span className="scan-line absolute left-[4%] h-0.5 w-[92%] rounded bg-[#2dd4a7] shadow-[0_0_12px_#2dd4a7]" />
                )}
              </div>
            </div>
            {focusPoint && (
              <span
                className="pointer-events-none absolute h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#2dd4a7]"
                style={{ left: `${focusPoint.x}%`, top: `${focusPoint.y}%` }}
                aria-hidden
              />
            )}
            <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
              <span className={cn("h-2 w-2 rounded-full bg-[#2dd4a7]", status === "scanning" && "pulse-ring")} aria-hidden />
              {status === "starting" ? "Iniciando cámara…" : "Buscando código…"}
              {resolution && <span className="text-white/70">{resolution}</span>}
            </div>
          </>
        )}
      </div>

      <div className="space-y-4 px-5 py-5 sm:px-6">
        {status === "error" && (
          <div role="alert" className="rounded-2xl border border-[var(--warning-border)] bg-[var(--warning-bg)] p-4 text-sm text-[var(--warning-text)]">
            <p className="flex gap-2"><CameraOff size={17} className="mt-0.5 shrink-0" aria-hidden />{errorMsg}</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => void startCamera()}>
              <RefreshCw size={14} aria-hidden /> Reintentar
            </Button>
          </div>
        )}

        {scanning && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="danger" onClick={stopCamera}>
              <CameraOff size={17} aria-hidden /> Detener cámara
            </Button>
            {torchSupported && (
              <Button variant="secondary" onClick={toggleTorch} aria-pressed={torchOn}>
                {torchOn ? <FlashlightOff size={17} aria-hidden /> : <Flashlight size={17} aria-hidden />}
                {torchOn ? "Apagar linterna" : "Linterna"}
              </Button>
            )}
            {devices.length > 1 && (
              <label className="flex items-center gap-2 text-sm">
                <SwitchCamera size={17} aria-hidden className="text-[var(--muted)]" />
                <span className="sr-only">Elegir cámara</span>
                <Select
                  value={deviceId}
                  onChange={(e) => void startCamera(e.target.value)}
                  className="h-11 w-auto max-w-56"
                  aria-label="Elegir cámara"
                >
                  {devices.map((d, i) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || `Cámara ${i + 1}`}
                    </option>
                  ))}
                </Select>
              </label>
            )}
            {zoom && (
              <label className="flex min-w-44 flex-1 items-center gap-2 text-sm text-[var(--muted)]">
                Zoom
                <input
                  type="range"
                  min={zoom.min}
                  max={zoom.max}
                  step={zoom.step || 0.1}
                  value={zoom.value}
                  onChange={(e) => void applyZoom(Number(e.target.value))}
                  className="flex-1"
                  aria-label="Zoom de la cámara"
                />
                <span className="w-10 font-medium text-[var(--text)]">{zoom.value.toFixed(1)}×</span>
              </label>
            )}
            {focusSupported && (
              <span className="flex items-center gap-1 text-xs text-[var(--muted)]">
                <Focus size={14} aria-hidden /> Toca el visor para enfocar
              </span>
            )}
          </div>
        )}

        {/* Subida de imagen / PDF */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files[0];
            if (file) void handleFile(file);
          }}
          className={cn(
            "rounded-3xl border-2 border-dashed p-5 text-center transition-colors",
            dragOver ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--surface-muted)]",
          )}
        >
          <ImageUp size={26} className="mx-auto text-[var(--accent)]" aria-hidden />
          <p className="mt-2 text-sm font-medium">Arrastra una imagen, captura o PDF</p>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            También puedes pegar una captura con Ctrl+V o con el botón. Solo se lee el portapapeles cuando lo pides y nada se sube a ningún servidor.
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={Boolean(fileBusy) || pasteBusy}>
              {fileBusy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <FileUp size={16} aria-hidden />}
              {fileBusy || "Elegir archivo"}
            </Button>
            <Button variant="outline" onClick={() => void pasteFromClipboard()} disabled={Boolean(fileBusy) || pasteBusy}>
              {pasteBusy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <ClipboardPaste size={16} aria-hidden />}
              {pasteBusy ? "Leyendo el portapapeles…" : "Pegar del portapapeles"}
            </Button>
          </div>
          <p aria-live="polite" className="sr-only">
            {pasteBusy ? "Leyendo el portapapeles…" : fileBusy}
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf,.pdf"
            className="sr-only"
            aria-label="Subir imagen o PDF con un código"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = "";
            }}
          />
          {fileError && <p role="alert" className="mt-3 text-sm text-[var(--danger)]">{fileError}</p>}
        </div>

        <div className="grid gap-1 rounded-3xl bg-[var(--surface-muted)] px-4 py-2 sm:grid-cols-2 sm:gap-4">
          <Switch
            checked={continuous}
            onChange={setContinuous}
            label="Escaneo continuo"
            description="Sigue escaneando tras cada código (sin repetir el mismo durante 4 s)"
          />
          <Switch
            checked={autoSave}
            onChange={setAutoSave}
            label="Guardar en historial"
            description="Solo en este dispositivo (IndexedDB), nunca en un servidor"
          />
        </div>

        <details className="group rounded-3xl border border-[var(--border)] px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium">¿Ya tienes el contenido? Pégalo y analízalo</summary>
          <div className="mt-3 space-y-2">
            <Textarea
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="https://… · WIFI:T:WPA;S:… · texto libre"
              aria-label="Contenido a analizar"
            />
            <Button onClick={analyzeManual} disabled={!manualText.trim()}>Analizar contenido</Button>
          </div>
        </details>

        <div className="flex flex-wrap items-center gap-1.5" aria-label="Formatos compatibles">
          {["QR", "DataMatrix", "Aztec", "PDF417", "EAN-13", "UPC", "Code 128", "Code 39", "ITF", "Codabar"].map((f) => (
            <Badge key={f} className="bg-[var(--surface-muted)] text-[var(--muted)]">{f}</Badge>
          ))}
          <span className="ml-auto flex items-center gap-1 text-xs text-[var(--muted)]">
            <ShieldCheck size={14} aria-hidden /> Sin cuenta · Sin anuncios · 100 % en tu dispositivo
          </span>
        </div>
      </div>
    </Card>
  );
}
