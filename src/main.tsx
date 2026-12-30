import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { loadState, saveState } from '@/services/storageService';
import { isSyncConfigured, onAuthChange, pullCloudState, pushCloudState, uploadImageIfNeeded, getUserId } from '@/services/syncService';
import { useReceiptStore } from '@/store/useReceiptStore';

const syncState = () => ({
  trips: useReceiptStore.getState().trips,
  cards: useReceiptStore.getState().cards,
  receipts: useReceiptStore.getState().receipts,
  companions: useReceiptStore.getState().companions,
  splitExpenses: useReceiptStore.getState().splitExpenses,
  settlements: useReceiptStore.getState().settlements,
  currentTripId: useReceiptStore.getState().currentTripId,
  selectedCardId: useReceiptStore.getState().selectedCardId,
});

type SyncPayload = ReturnType<typeof syncState> & { updatedAt?: string };

const fingerprint = (s: ReturnType<typeof syncState>) => JSON.stringify(s);

let syncReady = !isSyncConfigured();
let lastPushedFingerprint = '';
let localUpdatedAt: string | undefined;
let latest: SyncPayload | undefined;
let latestFp = '';
/** 本機有尚未確認上雲的修改；此時不可讓雲端整份覆蓋本機。 */
let localDirty = false;
/** 啟動還原／首次同步完成前，不把既有本機資料視為「未上雲修改」。 */
let bootstrapped = false;

function hasLocalData(state: ReturnType<typeof syncState>) {
  return state.receipts.length > 0
    || state.cards.length > 0
    || state.companions.length > 0
    || state.splitExpenses.length > 0
    || state.settlements.length > 0
    || state.trips.some((t) => t.id !== 'trip-1' || t.name !== '我的帳本' || t.startDate || t.endDate || t.jpyToTwd !== null);
}

function hasContent(state: {
  receipts?: unknown[];
  cards?: unknown[];
  companions?: unknown[];
  splitExpenses?: unknown[];
  settlements?: unknown[];
}) {
  return (state.receipts?.length ?? 0) > 0
    || (state.cards?.length ?? 0) > 0
    || (state.companions?.length ?? 0) > 0
    || (state.splitExpenses?.length ?? 0) > 0
    || (state.settlements?.length ?? 0) > 0;
}

function parseTime(v?: string) {
  const t = v ? Date.parse(v) : NaN;
  return Number.isFinite(t) ? t : 0;
}

async function savePendingLocal() {
  if (!latest) return;
  const payload = latest;
  window.clearTimeout(saveTimer);
  await saveState(payload);
}

async function pushPendingCloud() {
  if (!latest || !isSyncConfigured() || !syncReady) return;
  const uid = await getUserId();
  if (!uid) return;
  const fp = latestFp;
  if (fp === lastPushedFingerprint) { localDirty = false; return; }
  const toPush: SyncPayload = { ...latest, updatedAt: localUpdatedAt ?? new Date().toISOString() };
  try {
    await pushCloudState(toPush);
    lastPushedFingerprint = fp;
    localDirty = false;
    for (const r of toPush.receipts) {
      if (r.imageId) void uploadImageIfNeeded(r.imageId).catch(() => {});
    }
  } catch (err) {
    // 失敗時保留 latest / localDirty，下次網路恢復、切回或再有變動時重試；不覆蓋雲端。
    console.warn('cloud sync push failed', err);
  }
}

/** 切到背景或離開前，立即把待存的本機狀態寫入 IndexedDB 並嘗試上雲。 */
async function flushPending() {
  window.clearTimeout(saveTimer);
  window.clearTimeout(pushTimer);
  await savePendingLocal();
  await pushPendingCloud();
}

let syncInFlight: Promise<void> | null = null;
async function syncFromCloud() {
  if (syncInFlight) return syncInFlight;
  syncInFlight = (async () => {
  if (!isSyncConfigured()) { syncReady = true; return; }
  const uid = await getUserId();
  if (!uid) { syncReady = true; return; }
  syncReady = false;
  try {
    const cloud = await pullCloudState();
    const local = syncState();
    const localFp = fingerprint(local);
    const localHas = hasContent(local);
    const localTs = parseTime(localUpdatedAt);

    if (!cloud) {
      // 雲端還沒有資料時，只在本機真的有內容才上傳，避免新裝置把雲端蓋成空白。
      if (hasLocalData(local)) {
        const payload: SyncPayload = { ...local, updatedAt: new Date().toISOString() };
        await pushCloudState(payload);
        localUpdatedAt = payload.updatedAt;
        lastPushedFingerprint = localFp;
      }
      localDirty = false;
      syncReady = true;
      return;
    }

    const cloudPayload: SyncPayload = {
      trips: cloud.trips ?? [],
      cards: cloud.cards ?? [],
      receipts: cloud.receipts ?? [],
      companions: cloud.companions ?? [],
      splitExpenses: cloud.splitExpenses ?? [],
      settlements: cloud.settlements ?? [],
      currentTripId: cloud.currentTripId ?? '',
      selectedCardId: cloud.selectedCardId ?? '',
      updatedAt: cloud.updatedAt,
    };
    const cloudFp = fingerprint(cloudPayload);
    const cloudHas = hasContent(cloudPayload);
    const cloudTs = parseTime(cloudPayload.updatedAt);

    // 內容相同：只對齊同步標記，不覆蓋畫面。
    if (cloudFp === localFp) {
      localUpdatedAt = cloudPayload.updatedAt ?? localUpdatedAt;
      lastPushedFingerprint = cloudFp;
      localDirty = false;
      syncReady = true;
      return;
    }

    // 本機有尚未確認上雲的修改：先保住本機，不用雲端整份覆蓋。
    if (localDirty) {
      const payload: SyncPayload = { ...local, updatedAt: new Date().toISOString() };
      await pushCloudState(payload);
      localUpdatedAt = payload.updatedAt;
      lastPushedFingerprint = localFp;
      localDirty = false;
      syncReady = true;
      return;
    }

    // 雲端空、本機有內容：補上雲端（防止空雲端把本機清空）。
    if (!cloudHas && localHas) {
      const payload: SyncPayload = { ...local, updatedAt: new Date().toISOString() };
      await pushCloudState(payload);
      localUpdatedAt = payload.updatedAt;
      lastPushedFingerprint = localFp;
      syncReady = true;
      return;
    }

    // 本機空、雲端有內容：拉下雲端。
    if (cloudHas && !localHas) {
      lastPushedFingerprint = cloudFp;
      localUpdatedAt = cloudPayload.updatedAt;
      useReceiptStore.getState().replaceAll(cloudPayload);
      await saveState(cloudPayload);
      syncReady = true;
      return;
    }

    // 兩邊都有內容但不同：用 updatedAt 判斷；無時間戳時優先雲端，避免本機舊資料誤蓋雲端。
    if (localTs > cloudTs) {
      const payload: SyncPayload = { ...local, updatedAt: new Date().toISOString() };
      await pushCloudState(payload);
      localUpdatedAt = payload.updatedAt;
      lastPushedFingerprint = localFp;
      syncReady = true;
      return;
    }

    lastPushedFingerprint = cloudFp;
    localUpdatedAt = cloudPayload.updatedAt;
    useReceiptStore.getState().replaceAll(cloudPayload);
    await saveState(cloudPayload);
    syncReady = true;
  } catch (err) {
    console.warn('cloud sync failed', err);
    // 同步失敗時不開放自動上傳，避免不確定狀態覆蓋雲端。
  }
  })().finally(() => { syncInFlight = null; });
  return syncInFlight;
}

async function bootstrap() {
  const local = await loadState();
  localUpdatedAt = local?.updatedAt;
  useReceiptStore.getState().hydrate(local);
  await syncFromCloud();
  bootstrapped = true;
  onAuthChange(() => { void syncFromCloud(); });
}

void bootstrap();

let saveTimer: number | undefined;
let pushTimer: number | undefined;
useReceiptStore.subscribe((state) => {
  if (!state.hydrated) return;
  const base = syncState();
  const fp = fingerprint(base);
  if (fp !== lastPushedFingerprint) {
    localUpdatedAt = new Date().toISOString();
    if (bootstrapped) localDirty = true;
  }
  const payload: SyncPayload = { ...base, updatedAt: localUpdatedAt };
  latest = payload;
  latestFp = fp;
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    void savePendingLocal().then(() => {
      if (isSyncConfigured()) {
        window.clearTimeout(pushTimer);
        pushTimer = window.setTimeout(() => { void pushPendingCloud(); }, 1200);
      }
    });
  }, 250);
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') void flushPending();
});
window.addEventListener('pagehide', () => { void flushPending(); });
window.addEventListener('online', () => { void pushPendingCloud(); });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
