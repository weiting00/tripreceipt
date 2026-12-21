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
  currentTripId: useReceiptStore.getState().currentTripId,
  selectedCardId: useReceiptStore.getState().selectedCardId,
});

let syncReady = !isSyncConfigured();
let lastPushed = '';

function hasLocalData(state: ReturnType<typeof syncState>) {
  return state.receipts.length > 0
    || state.cards.length > 0
    || state.trips.some((t) => t.id !== 'trip-1' || t.name !== '我的旅程' || t.startDate || t.endDate || t.jpyToTwd !== null);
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
    if (cloud) {
      const payload = {
        trips: cloud.trips ?? [],
        cards: cloud.cards ?? [],
        receipts: cloud.receipts ?? [],
        currentTripId: cloud.currentTripId ?? '',
        selectedCardId: cloud.selectedCardId ?? '',
      };
      const local = syncState();
      const cloudHasContent = (payload.receipts?.length ?? 0) > 0 || (payload.cards?.length ?? 0) > 0;
      const localHasContent = local.receipts.length > 0 || local.cards.length > 0;
      // 避免空白裝置先把雲端覆蓋成空資料後，另一台有資料的裝置登入時被清空。
      if (!cloudHasContent && localHasContent) {
        await pushCloudState(local);
        lastPushed = JSON.stringify(local);
        syncReady = true;
        return;
      }
      lastPushed = JSON.stringify(payload);
      useReceiptStore.getState().replaceAll(cloud);
      await saveState(payload);
      syncReady = true;
    } else {
      // 雲端還沒有資料時，只在本機真的有內容才上傳，避免新裝置把雲端蓋成空白。
      const local = syncState();
      if (hasLocalData(local)) {
        await pushCloudState(local);
        lastPushed = JSON.stringify(local);
      }
      syncReady = true;
    }
  } catch (err) {
    console.warn('cloud sync failed', err);
    // 同步失敗時不開放自動上傳，避免不確定狀態覆蓋雲端。
  }
  })().finally(() => { syncInFlight = null; });
  return syncInFlight;
}

async function bootstrap() {
  const local = await loadState();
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
    const payload = {
      trips: state.trips,
      cards: state.cards,
      receipts: state.receipts,
      currentTripId: state.currentTripId,
      selectedCardId: state.selectedCardId,
    };
    void saveState(payload);

    if (isSyncConfigured()) {
      window.clearTimeout(pushTimer);
      pushTimer = window.setTimeout(async () => {
        if (!syncReady) return;
        const uid = await getUserId();
        if (!uid) return;
        const next = JSON.stringify(payload);
        if (next === lastPushed) return;
        try {
          await pushCloudState(payload);
          lastPushed = next;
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

