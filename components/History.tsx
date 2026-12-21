"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Copy, Download, FileJson, FileSpreadsheet, History as HistoryIcon, Search,
  Star, Trash2, Upload,
} from "lucide-react";
import { TYPE_LABELS, type ContentType } from "@/lib/analyze";
import { deleteScans, getDb, listScans, updateScan } from "@/lib/db";
import {
  buildCsv, buildJson, downloadText, parseImportedJson, type ScanRecord,
} from "@/lib/export";
import { formatLabel } from "@/lib/formats";
import { useAppStore } from "@/lib/store";
import { cn, copyText, formatDateTime } from "@/lib/utils";
import { Badge, Button, Card, Input, Label, Select, Textarea } from "./ui/ui";

export function History() {
  const historyVersion = useAppStore((s) => s.historyVersion);
  const bumpHistory = useAppStore((s) => s.bumpHistory);
  const setResult = useAppStore((s) => s.setResult);
  const setView = useAppStore((s) => s.setView);
  const showToast = useAppStore((s) => s.showToast);

  const [records, setRecords] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("todos");
  const [folderFilter, setFolderFilter] = useState("todas");
  const [favOnly, setFavOnly] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, { note: string; folder: string; tags: string }>>({});
  const importRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    try {
      setRecords(await listScans());
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh, historyVersion]);

  const folders = useMemo(
    () => Array.from(new Set(records.map((r) => r.folder).filter(Boolean))).sort(),
    [records],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      if (favOnly && !r.favorite) return false;
      if (typeFilter !== "todos" && r.type !== typeFilter) return false;
      if (folderFilter !== "todas" && r.folder !== folderFilter) return false;
      if (!q) return true;
      return [r.text, r.note, r.folder, r.tags.join(" "), r.format]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [records, query, typeFilter, folderFilter, favOnly]);

  const toggleSelected = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const remove = async (ids: number[]) => {
    if (ids.length === 0) return;
    if (!window.confirm(`¿Eliminar ${ids.length} escaneo(s) del historial local? No se puede deshacer.`)) return;
    await deleteScans(ids);
    setSelected(new Set());
    bumpHistory();
    showToast(ids.length === 1 ? "Escaneo eliminado" : `${ids.length} escaneos eliminados`);
  };

  const toggleFavorite = async (record: ScanRecord) => {
    if (!record.id) return;
    await updateScan(record.id, { favorite: !record.favorite });
    bumpHistory();
  };

  const openRecord = (record: ScanRecord) => {
    setResult({
      text: record.text,
      format: record.format,
      scannedAt: record.createdAt,
      source: record.source,
      savedId: record.id,
    });
    setView("escanear");
    window.history.replaceState(null, "", "/");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveDraft = async (record: ScanRecord) => {
    if (!record.id) return;
    const draft = drafts[record.id];
    if (!draft) return;
    await updateScan(record.id, {
      note: draft.note,
      folder: draft.folder.trim(),
      tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean),
    });
    bumpHistory();
    showToast("Nota, carpeta y etiquetas guardadas");
  };

  const importJson = async (file: File) => {
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error("Archivo demasiado grande.");
      const imported = parseImportedJson(await file.text());
      if (imported.length === 0) {
        showToast("El archivo no contenía escaneos válidos");
        return;
      }
      const key = (r: { createdAt: number; text: string }) => `${r.createdAt}|${r.text}`;
      const seen = new Set((await listScans()).map(key));
      const fresh = imported.filter((r) => !seen.has(key(r)) && Boolean(seen.add(key(r))));
      await getDb().scans.bulkAdd(fresh as ScanRecord[]);
      bumpHistory();
      showToast(`${fresh.length} escaneo(s) importados, ${imported.length - fresh.length} duplicado(s) omitidos`);
    } catch {
      showToast("No se pudo importar: el archivo no es un JSON de QR Pro válido");
    }
  };

  const exportRecords = selected.size > 0 ? records.filter((r) => r.id && selected.has(r.id)) : filtered;

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <HistoryIcon size={20} className="text-[var(--accent)]" aria-hidden />
        <h2 className="text-lg font-bold">Historial local</h2>
        <Badge>{records.length} escaneo{records.length === 1 ? "" : "s"}</Badge>
      </div>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Ilimitado y solo en este dispositivo (IndexedDB). Si borras los datos del navegador, se borra el historial:
        expórtalo si quieres una copia.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
        <label className="relative block">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden />
          <span className="sr-only">Buscar en el historial</span>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por contenido, nota, carpeta o etiqueta…"
            className="pl-10"
            type="search"
          />
        </label>
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filtrar por tipo" className="sm:w-40">
          <option value="todos">Todos los tipos</option>
          {(Object.keys(TYPE_LABELS) as ContentType[]).map((t) => (
            <option key={t} value={t}>{TYPE_LABELS[t]}</option>
          ))}
        </Select>
        <Select value={folderFilter} onChange={(e) => setFolderFilter(e.target.value)} aria-label="Filtrar por carpeta" className="sm:w-44">
          <option value="todas">Todas las carpetas</option>
          {folders.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </Select>
        <Button
          variant={favOnly ? "primary" : "secondary"}
          onClick={() => setFavOnly(!favOnly)}
          aria-pressed={favOnly}
        >
          <Star size={16} aria-hidden fill={favOnly ? "currentColor" : "none"} /> Favoritos
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={exportRecords.length === 0}
          onClick={() => downloadText(buildCsv(exportRecords), "qr-pro-historial.csv", "text/csv;charset=utf-8")}
        >
          <FileSpreadsheet size={15} aria-hidden /> Exportar CSV (Excel)
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={exportRecords.length === 0}
          onClick={() => downloadText(buildJson(exportRecords), "qr-pro-historial.json", "application/json;charset=utf-8")}
        >
          <FileJson size={15} aria-hidden /> Exportar JSON
        </Button>
        <Button variant="outline" size="sm" onClick={() => importRef.current?.click()}>
          <Upload size={15} aria-hidden /> Importar JSON
        </Button>
        <input
          ref={importRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Importar historial en JSON"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importJson(file);
            e.target.value = "";
          }}
        />
        {selected.size > 0 && (
          <>
            <span className="text-sm text-[var(--muted)]">{selected.size} seleccionado(s)</span>
            <Button variant="danger" size="sm" onClick={() => void remove(Array.from(selected))}>
              <Trash2 size={15} aria-hidden /> Eliminar selección
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>Limpiar</Button>
          </>
        )}
        {filtered.length > 0 && selected.size === 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelected(new Set(filtered.map((r) => r.id!).filter(Boolean)))}
          >
            Seleccionar visibles ({filtered.length})
          </Button>
        )}
      </div>

      {loading ? (
        <p className="py-14 text-center text-sm text-[var(--muted)]">Cargando tu historial local…</p>
      ) : filtered.length === 0 ? (
        <div className="py-14 text-center">
          <HistoryIcon size={38} className="mx-auto text-[var(--muted)]" aria-hidden />
          <p className="mt-3 font-medium">
            {records.length === 0 ? "Todavía no hay escaneos" : "Nada coincide con esos filtros"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--muted)]">
            {records.length === 0
              ? "Escanea tu primer código y aparecerá aquí, guardado solo en este dispositivo."
              : "Prueba con otra búsqueda o quita algún filtro."}
          </p>
          {records.length === 0 && (
            <Button className="mt-4" onClick={() => setView("escanear")}>Ir a escanear</Button>
          )}
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-[var(--border)]">
          {filtered.map((record) => {
            const expanded = expandedId === record.id;
            const draft = record.id ? drafts[record.id] : undefined;
            return (
              <li key={record.id} className="py-3.5">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={record.id ? selected.has(record.id) : false}
                    onChange={() => record.id && toggleSelected(record.id)}
                    aria-label={`Seleccionar escaneo: ${record.text.slice(0, 40)}`}
                    className="mt-1.5 h-4 w-4 shrink-0 accent-[#6d5cff]"
                  />
                  <button type="button" onClick={() => openRecord(record)} className="min-w-0 flex-1 text-left">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <Badge>{TYPE_LABELS[record.type as ContentType] ?? record.type}</Badge>
                      <span className="text-xs text-[var(--muted)]">
                        {formatLabel(record.format)} · {formatDateTime(record.createdAt)}
                      </span>
                      {record.folder && <Badge className="bg-[var(--surface-muted)] text-[var(--muted)]">{record.folder}</Badge>}
                      {record.tags.map((tag) => (
                        <span key={tag} className="text-xs font-medium text-[var(--accent)]">#{tag}</span>
                      ))}
                    </span>
                    <span className="mt-1 line-clamp-2 break-all text-sm font-medium">{record.text}</span>
                    {record.note && <span className="mt-0.5 block text-xs text-[var(--muted)]">{record.note}</span>}
                  </button>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button size="icon" variant="ghost" aria-label={record.favorite ? "Quitar de favoritos" : "Marcar favorito"} aria-pressed={record.favorite} onClick={() => void toggleFavorite(record)}>
                      <Star size={17} aria-hidden fill={record.favorite ? "currentColor" : "none"} className={record.favorite ? "text-amber-500" : ""} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Copiar contenido"
                      onClick={async () => showToast((await copyText(record.text)) ? "Copiado al portapapeles" : "No se pudo copiar")}
                    >
                      <Copy size={16} aria-hidden />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Editar nota, carpeta y etiquetas"
                      aria-expanded={expanded}
                      onClick={() => {
                        if (!record.id) return;
                        setDrafts((d) => ({
                          ...d,
                          [record.id!]: d[record.id!] ?? { note: record.note, folder: record.folder, tags: record.tags.join(", ") },
                        }));
                        setExpandedId(expanded ? null : record.id);
                      }}
                    >
                      <Download size={16} className={cn("rotate-180 transition-transform", expanded && "rotate-0")} aria-hidden />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label="Eliminar escaneo" onClick={() => record.id && void remove([record.id])}>
                      <Trash2 size={16} aria-hidden className="text-[var(--danger)]" />
                    </Button>
                  </div>
                </div>

                {expanded && record.id && draft && (
                  <div className="ml-7 mt-3 grid gap-3 rounded-3xl bg-[var(--surface-muted)] p-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Label htmlFor={`note-${record.id}`}>Nota</Label>
                      <Textarea
                        id={`note-${record.id}`}
                        value={draft.note}
                        onChange={(e) => setDrafts((d) => ({ ...d, [record.id!]: { ...draft, note: e.target.value } }))}
                        placeholder="Para qué era este código…"
                        className="min-h-16"
                      />
                    </div>
                    <div>
                      <Label htmlFor={`folder-${record.id}`}>Carpeta</Label>
                      <Input
                        id={`folder-${record.id}`}
                        value={draft.folder}
                        onChange={(e) => setDrafts((d) => ({ ...d, [record.id!]: { ...draft, folder: e.target.value } }))}
                        placeholder="Trabajo, Viajes…"
                        list="qr-pro-folders"
                      />
                    </div>
                    <div>
                      <Label htmlFor={`tags-${record.id}`}>Etiquetas (separadas por comas)</Label>
                      <Input
                        id={`tags-${record.id}`}
                        value={draft.tags}
                        onChange={(e) => setDrafts((d) => ({ ...d, [record.id!]: { ...draft, tags: e.target.value } }))}
                        placeholder="wifi, casa"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Button size="sm" onClick={() => void saveDraft(record)}>Guardar cambios</Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <datalist id="qr-pro-folders">
        {folders.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
    </Card>
  );
}
