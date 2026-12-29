import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCheck, ReceiptText, Users } from 'lucide-react';
import type { ReceiptItem } from '@/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ReceiptEditor } from '@/components/ReceiptCard';
import { AmountSyncGuard } from '@/components/AmountSyncDialog';
import { ReceiptDeleteGuard } from '@/components/ReceiptDeleteDialog';
import { ReceiptsPage } from '@/pages/ReceiptsPage';
import { ReconcilePage } from '@/pages/ReconcilePage';
import { AnomaliesPage } from '@/pages/AnomaliesPage';
import { SplitPage } from '@/pages/SplitPage';
import { ReviewPage } from '@/pages/ReviewPage';
import { LoginPage } from '@/pages/LoginPage';
import { useReceiptStore, type TabKey } from '@/store/useReceiptStore';
import { TripManager } from '@/components/TripManager';
import { AccountChip } from '@/components/AccountChip';
import { computeAnomalies } from '@/logic/calcEngine';
import { useVisualViewport } from '@/hooks/useVisualViewport';
import { loadImage, saveImage } from '@/services/storageService';
import { prepareImage } from '@/services/imageService';
import { uploadImageIfNeeded } from '@/services/syncService';
import { applyDraft, getProvider } from '@/services/aiService';
import { useAuthState } from '@/hooks/useAuthState';

const tabs: { key: TabKey; label: string; icon: typeof ReceiptText }[] = [
  { key: 'receipts', label: '收據', icon: ReceiptText },
  { key: 'reconcile', label: '對帳', icon: CheckCheck },
  { key: 'anomalies', label: '異常', icon: AlertTriangle },
  { key: 'split', label: '分帳', icon: Users },
];

export default function App() {
  useVisualViewport();
  const { configured, authed } = useAuthState();
  const activeTab = useReceiptStore((s) => s.activeTab);
  const setActiveTab = useReceiptStore((s) => s.setActiveTab);
  const receipts = useReceiptStore((s) => s.receipts);
  const currentTripId = useReceiptStore((s) => s.currentTripId);
  const trips = useReceiptStore((s) => s.trips);
  const setCurrentTrip = useReceiptStore((s) => s.setCurrentTrip);
  const reviewMode = useReceiptStore((s) => s.reviewMode);
  const highlightReceiptId = useReceiptStore((s) => s.highlightReceiptId);
  const markRecent = useReceiptStore((s) => s.markRecent);
  const anomalyCount = computeAnomalies(receipts, currentTripId).length;

  useEffect(() => {
    if (!highlightReceiptId) return;
    const timer = window.setTimeout(() => markRecent(null), 8000);
    return () => window.clearTimeout(timer);
  }, [highlightReceiptId, markRecent]);

  if (configured && !authed) {
    return <LoginPage />;
  }

  if (reviewMode) {
    return (
      <div className="mx-auto min-h-screen max-w-md bg-white shadow-sm">
        <ReviewPage />
        <GlobalEditor />
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-md bg-slate-50 shadow-sm">
      {/* ID 是最高層級；旅程在它下面（小而不佔位，預留之後加旅程）。 */}
      <div className="flex items-center gap-2 border-b border-slate-100 bg-white px-4 py-1.5">
        <span className="shrink-0 text-[12px] font-bold tracking-wide text-primary">TripReceipt Align</span>
        <AccountChip />
      </div>
      <div className="flex items-center gap-1.5 border-b border-slate-200 bg-white px-3 py-1">
        <span className="shrink-0 text-[12px] text-slate-400">旅程</span>
        <Select value={currentTripId} onValueChange={setCurrentTrip}>
          <SelectTrigger aria-label="選擇旅程" className="h-11 min-w-0 max-w-[72%] flex-1 rounded-full border-transparent bg-slate-50 px-2.5 text-[12px] font-medium text-slate-700 tabular-nums">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {trips.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                {t.name}{t.startDate && t.endDate ? ` ${t.startDate.slice(5)}–${t.endDate.slice(5)}` : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <TripManager />
      </div>

      <main className="bg-slate-50 pb-24">
        {activeTab === 'receipts' && <ReceiptsPage />}
        {activeTab === 'reconcile' && <ReconcilePage />}
        {activeTab === 'anomalies' && <AnomaliesPage />}
        {activeTab === 'split' && <SplitPage />}
      </main>

      <GlobalEditor />

      <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-slate-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="flex">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <Button
                key={tab.key}
                variant="ghost"
                className={cn(
                  'relative flex h-16 flex-1 flex-col gap-0.5 rounded-none text-[12px]',
                  active ? 'text-primary' : 'text-slate-400',
                )}
                onClick={() => setActiveTab(tab.key)}
              >
                <Icon className="h-5 w-5" />
                {tab.label}
                {tab.key === 'anomalies' && anomalyCount > 0 && (
                  <span className="absolute right-[25%] top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[12px] text-white tabular-nums">
                    {anomalyCount}
                  </span>
                )}
              </Button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

/** 編輯用整頁覆蓋層，不切換 Tab：從哪頁按編輯，關掉就回哪頁。 */
function GlobalEditor() {
  const editingReceiptId = useReceiptStore((s) => s.editingReceiptId);
  const closeEditor = useReceiptStore((s) => s.closeEditor);
  const receipts = useReceiptStore((s) => s.receipts);
  const cards = useReceiptStore((s) => s.cards);
  const requestReceiptUpdate = useReceiptStore((s) => s.requestReceiptUpdate);
  const saveNewReceipt = useReceiptStore((s) => s.saveNewReceipt);
  const newReceiptDraft = useReceiptStore((s) => s.newReceiptDraft);
  const replaceReceipt = useReceiptStore((s) => s.replaceReceipt);
  const requestDeleteReceipt = useReceiptStore((s) => s.requestDeleteReceipt);
  const setReceiptStatus = useReceiptStore((s) => s.setReceiptStatus);
  const markRecent = useReceiptStore((s) => s.markRecent);
  const [photoVersion, setPhotoVersion] = useState(0);
  const isNew = newReceiptDraft?.id === editingReceiptId;
  const item = isNew ? newReceiptDraft : receipts.find((r) => r.id === editingReceiptId);

  const rerecognize = async (id: string): Promise<ReceiptItem> => {
    const current = receipts.find((r) => r.id === id);
    if (!current?.imageId) throw new Error('這筆沒有照片');
    setReceiptStatus(id, 'PENDING');
    try {
      const blob = await loadImage(current.imageId);
      if (!blob) throw new Error('找不到照片');
      const next = applyDraft(current, await getProvider().parseReceipt(blob));
      replaceReceipt(id, next);
      markRecent(id);
      return next;
    } catch (error) {
      setReceiptStatus(id, current.status);
      throw error;
    }
  };

  /** 換照片（例如後來找到刷卡單）並用新照片重新辨識；同一個 imageId 覆蓋本機與雲端。 */
  const replacePhoto = async (id: string, file: File): Promise<ReceiptItem> => {
    const current = receipts.find((r) => r.id === id);
    if (!current) throw new Error('找不到這筆收據');
    setReceiptStatus(id, 'PENDING');
    try {
      const blob = await prepareImage(file);
      const imageId = current.imageId ?? `img-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await saveImage(imageId, blob);
      const next = applyDraft(current, await getProvider().parseReceipt(blob));
      replaceReceipt(id, { ...next, imageId });
      await uploadImageIfNeeded(imageId).catch((err) => console.warn('上傳新照片失敗', err));
      setPhotoVersion((v) => v + 1);
      markRecent(id);
      return next;
    } catch (error) {
      setReceiptStatus(id, current.status);
      throw error;
    }
  };

  return (
    <>
      {item && (
        <ReceiptEditor
          item={item}
          cards={cards}
          photoVersion={photoVersion}
          isNew={isNew}
          onUpdate={isNew ? (_id, patch) => saveNewReceipt(patch) : requestReceiptUpdate}
          onRerecognize={isNew ? undefined : rerecognize}
          onReplacePhoto={isNew ? undefined : replacePhoto}
          onDelete={isNew ? undefined : requestDeleteReceipt}
          onClose={closeEditor}
        />
      )}
      <AmountSyncGuard />
      <ReceiptDeleteGuard />
    </>
  );
}
