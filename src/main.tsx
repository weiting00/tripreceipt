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

function hasLocalData(state: ReturnType<typeof syncState>) {
  return state.receipts.length > 0
    || state.cards.length > 0
    || state.companions.length > 0
    || state.splitExpenses.length > 0
    || state.settlements.length > 0
    || state.trips.some((t) => t.id !== 'trip-1' || t.name !== '我的旅程' || t.startDate || t.endDate || t.jpyToTwd !== null);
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
      syncReady = true;
      return;
    }

    // 雲端空、 本機有內容：補上雲端（防止空雲端把本機清空）。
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
  onAuthChange(() => { void syncFromCloud(); });
}

void bootstrap();

let saveTimer: number | undefined;
let pushTimer: number | undefined;
useReceiptStore.subscribe((state) => {
  if (!state.hydrated) return;
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    const base = {
      trips: state.trips,
      cards: state.cards,
      receipts: state.receipts,
      companions: state.companions,
      splitExpenses: state.splitExpenses,
      settlements: state.settlements,
      currentTripId: state.currentTripId,
      selectedCardId: state.selectedCardId,
    };
    const fp = fingerprint(base);
    const changed = fp !== lastPushedFingerprint;
    if (changed) localUpdatedAt = new Date().toISOString();
    const payload: SyncPayload = { ...base, updatedAt: localUpdatedAt };
    void saveState(payload);

    if (isSyncConfigured()) {
      window.clearTimeout(pushTimer);
      pushTimer = window.setTimeout(async () => {
        if (!syncReady) return;
        const uid = await getUserId();
        if (!uid) return;
        if (fp === lastPushedFingerprint) return;
        try {
          const toPush: SyncPayload = { ...base, updatedAt: localUpdatedAt ?? new Date().toISOString() };
          await pushCloudState(toPush);
          lastPushedFingerprint = fp;
          for (const r of payload.receipts) {
            if (r.imageId) void uploadImageIfNeeded(r.imageId).catch(() => {});
          }
        } catch (err) {
          console.warn('cloud sync push failed', err);
        }
      }, 1200);
    }
  }, 250);
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

