import { useRef } from 'react';
import { Cloud, Loader2, Plus, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ReceiptCard } from '@/components/ReceiptCard';
import { useReceiptStore } from '@/store/useReceiptStore';
import { sortByDateTime } from '@/logic/calcEngine';
import { isSyncConfigured } from '@/services/syncService';
import { useAuthState } from '@/hooks/useAuthState';
import { useReceiptUpload } from '@/hooks/useReceiptUpload';

export function ReceiptsPage() {
  const {
    receipts, trips, currentTripId, cards, demoMode, highlightReceiptId,
    updateReceipt, requestDeleteReceipt, clearDemoData, openEditor,
  } = useReceiptStore();
  const list = sortByDateTime(receipts.filter((r) => r.tripId === currentTripId));
  const photoRef = useRef<HTMLInputElement>(null);
  const { uploading, error, setError, handleFiles } = useReceiptUpload();
  const { authed } = useAuthState();

  const syncConfigured = isSyncConfigured();
  const syncOn = syncConfigured && authed;
  return (
    <div className="space-y-5 px-5 py-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {syncOn ? (
            <span className="inline-flex items-center gap-1 font-label text-label-sm text-success"><Cloud className="h-3 w-3" />雲端同步中</span>
          ) : (
            <span className="font-label text-label-sm text-warning">只存這台裝置</span>
          )}
          {demoMode && <Badge variant="neutral">示範資料</Badge>}
        </div>
      </div>

      {/* 原生檔案選擇器：桌機開檔案視窗；iOS/Android 由系統問拍照／相簿／檔案。 */}
      <input
        ref={photoRef}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        className="hidden"
        onChange={(e) => { if (e.target.files) void handleFiles(e.target.files); e.target.value = ''; }}
      />

      <Card className="p-4">
        <Button className="h-12 w-full" onClick={() => photoRef.current?.click()}>
          <Plus className="h-5 w-5" />新增收據
        </Button>
        {demoMode && receipts.some((r) => r.tripId === currentTripId) && (
          <Button variant="ghost" size="sm" className="mt-2 w-full text-on-surface-variant" onClick={clearDemoData}>
            清空示範資料
          </Button>
        )}
      </Card>

      {uploading > 0 && (
        <p className="flex items-center gap-1.5 font-label text-label-sm text-primary">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />正在辨識 {uploading} 張…
        </p>
      )}
      {!syncConfigured && (
        <Card className="p-4">
          <p className="font-title text-title-md text-on-surface">雲端同步（避免資料遺失）</p>
          <p className="mt-1 font-body text-label-sm leading-5 text-on-surface-variant">
            還沒設定雲端，資料目前只在這台裝置。設定後用同一個 Email 登入，不同裝置也能看到同一份資料。
          </p>
        </Card>
      )}
      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-error-container px-3 py-2 font-body text-label-sm text-on-error-container">
          <span className="min-w-0 flex-1">
            {error}
            {error.includes('GEMINI_API_KEY') && (
              <span className="mt-1 block opacity-90">請在專案資料夾建立 .env，填入 GEMINI_API_KEY=你的金鑰，然後重啟 npm run dev。</span>
            )}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="關閉錯誤訊息"
            className="h-11 w-11 shrink-0 text-on-error-container"
            onClick={() => setError('')}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div className="flex items-center gap-2 pt-2">
        <span className="font-title text-title-md text-on-surface">收據列表</span>
        <span className="ml-auto font-label text-label-sm text-on-surface-variant tabular-nums">{list.length} 筆</span>
      </div>

      {list.map((item) => (
        <ReceiptCard
          key={item.id}
          item={item}
          allItems={receipts}
          cards={cards}
          highlighted={highlightReceiptId === item.id}
          onUpdate={updateReceipt}
          onDelete={requestDeleteReceipt}
          onEdit={openEditor}
        />
      ))}
    </div>
  );
}
