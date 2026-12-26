import { createStore, del, entries, get, set, setMany } from 'idb-keyval';
import type { Card, Companion, ReceiptItem, SettlementRecord, SplitExpense, Trip } from '@/types';

/**
 * 圖片 Blob 與結構化資料分開存放。
 * 注意：idb-keyval 的 createStore 若對同一個 DB name 建不同 store，會造成 object store 不存在錯誤。
 * 因此 state / images 使用不同 DB name。並相容舊版 tripreceipt-align/state 的資料。
 */
const stateStore = createStore('tripreceipt-align-state', 'state');
const imageStore = createStore('tripreceipt-align-images', 'images');
const legacyStateStore = createStore('tripreceipt-align', 'state');

export interface PersistedState {
  trips: Trip[];
  cards: Card[];
  receipts: ReceiptItem[];
  currentTripId: string;
  selectedCardId: string;
  companions?: Companion[];
  splitExpenses?: SplitExpense[];
  settlements?: SettlementRecord[];
  updatedAt?: string;
}

const STATE_KEY = 'app-state';
const META_KEY = 'sync-meta';

export interface SyncMeta { lastPushedAt?: string; lastPulledAt?: string }

export async function loadState(): Promise<PersistedState | undefined> {
  const current = await get<PersistedState>(STATE_KEY, stateStore);
  if (current) return current;
  // migrate legacy store (older broken build)
  try {
    const legacy = await get<PersistedState>(STATE_KEY, legacyStateStore);
    if (legacy) {
      await set(STATE_KEY, legacy, stateStore);
      return legacy;
    }
  } catch {
    // ignore legacy read errors
  }
  return undefined;
}

export async function saveState(state: PersistedState): Promise<void> {
  await set(STATE_KEY, state, stateStore);
}

export async function loadSyncMeta(): Promise<SyncMeta | undefined> {
  const meta = await get<SyncMeta>(META_KEY, stateStore);
  if (meta) return meta;
  try { return await get<SyncMeta>(META_KEY, legacyStateStore); } catch { return undefined; }
}
export async function saveSyncMeta(meta: SyncMeta): Promise<void> {
  await set(META_KEY, meta, stateStore);
}

export async function saveImage(imageId: string, image: Blob): Promise<void> {
  await set(imageId, image, imageStore);
}

export async function loadImage(imageId: string): Promise<Blob | undefined> {
  return get<Blob>(imageId, imageStore);
}

export async function deleteImage(imageId: string): Promise<void> {
  await del(imageId, imageStore);
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('圖片讀取失敗'));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  state: PersistedState;
  images: Record<string, string>; // imageId -> data URL
}

export async function exportBackup(state: PersistedState): Promise<BackupPayload> {
  const images: Record<string, string> = {};
  const all = await entries<string, Blob>(imageStore);
  const needed = new Set(state.receipts.map((r) => r.imageId).filter((id): id is string => !!id));
  for (const [key, value] of all) {
    if (needed.has(String(key)) && value instanceof Blob) {
      images[String(key)] = await blobToDataUrl(value);
    }
  }
  return { version: 1, exportedAt: new Date().toISOString(), state, images };
}

export async function importBackup(payload: BackupPayload): Promise<PersistedState> {
  if (!payload || payload.version !== 1 || !payload.state) throw new Error('備份檔格式不正確');
  const imagePairs: [IDBValidKey, Blob][] = [];
  for (const [id, dataUrl] of Object.entries(payload.images ?? {})) {
    imagePairs.push([id, await dataUrlToBlob(dataUrl)]);
  }
  if (imagePairs.length > 0) await setMany(imagePairs, imageStore);
  await saveState(payload.state);
  return payload.state;
}
