import Dexie, { type Table } from "dexie";
import type { ScanRecord } from "./export";
import type { QrStyle } from "./qr-render";

export interface GeneratedRecord {
  id?: number;
  payload: string;
  type: string;
  label: string;
  style: QrStyle;
  createdAt: number;
}

/**
 * Historial 100% local en IndexedDB (Dexie). Nada sale del dispositivo:
 * no hay servidor, ni cuenta, ni sincronización.
 */
class QrProDb extends Dexie {
  scans!: Table<ScanRecord, number>;
  generated!: Table<GeneratedRecord, number>;

  constructor() {
    super("qr-pro");
    this.version(1).stores({
      scans: "++id, createdAt, type, favorite, folder",
      generated: "++id, createdAt, type",
    });
  }
}

let instance: QrProDb | null = null;

export function getDb(): QrProDb {
  if (!instance) instance = new QrProDb();
  return instance;
}

export async function saveScan(record: Omit<ScanRecord, "id">): Promise<number> {
  return getDb().scans.add(record as ScanRecord);
}

export async function listScans(): Promise<ScanRecord[]> {
  return getDb().scans.orderBy("createdAt").reverse().toArray();
}

export async function updateScan(id: number, changes: Partial<ScanRecord>): Promise<void> {
  await getDb().scans.update(id, changes);
}

export async function deleteScans(ids: number[]): Promise<void> {
  await getDb().scans.bulkDelete(ids);
}

export async function saveGenerated(record: Omit<GeneratedRecord, "id">): Promise<number> {
  return getDb().generated.add(record as GeneratedRecord);
}

export async function listGenerated(): Promise<GeneratedRecord[]> {
  return getDb().generated.orderBy("createdAt").reverse().toArray();
}

export async function deleteGenerated(id: number): Promise<void> {
  await getDb().generated.delete(id);
}
