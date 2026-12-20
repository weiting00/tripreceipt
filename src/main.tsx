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

async function syncFromCloud() {
  if (!isSyncConfigured()) return;
  const uid = await getUserId();
  if (!uid) return;
  try {
    const cloud = await pullCloudState();
    if (cloud) {
      useReceiptStore.getState().replaceAll(cloud);
      await saveState(cloud);
    } else {
      await pushCloudState(syncState());
    }
  } catch (err) {
    console.warn('cloud sync failed', err);
  }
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
let lastPushed = '';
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

