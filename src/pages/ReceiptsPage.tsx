import { useEffect, useRef, useState } from 'react';
import { Cloud, Loader2, Plus, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ReceiptCard } from '@/components/ReceiptCard';
import { useReceiptStore } from '@/store/useReceiptStore';
import { sortByDateTime } from '@/logic/calcEngine';
import { isSyncConfigured, signInWithEmail, verifyOtp } from '@/services/syncService';
import { useAuthState } from '@/hooks/useAuthState';
import { useReceiptUpload } from '@/hooks/useReceiptUpload';

export function ReceiptsPage() {
  const {
    receipts, trips, currentTripId, cards, demoMode, highlightReceiptId,
    updateReceipt, deleteReceipt, clearDemoData, openEditor,
  } = useReceiptStore();
  const list = sortByDateTime(receipts.filter((r) => r.tripId === currentTripId));
  const photoRef = useRef<HTMLInputElement>(null);
  const { uploading, error, setError, handleFiles } = useReceiptUpload();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const { authed } = useAuthState();

  // 登入成功後，之前的驗證/辨識錯誤就不再是當前問題，清掉避免留著誤導。
  useEffect(() => {
    if (authed) setError('');
  }, [authed]);

  const syncConfigured = isSyncConfigured();
  const syncOn = syncConfigured && authed;
  return (
    <div className="space-y-5 px-5 py-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-[24px] font-semibold leading-8">收據</h1>
        <div className="flex items-center gap-2">
          {syncOn ? (
            <span className="inline-flex items-center gap-1 text-[10px] text-green-700"><Cloud className="h-3 w-3" />雲端同步中</span>
          ) : (
            <span className="text-[10px] text-amber-700">只存這台裝置</span>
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
        <Button className="h-12 w-full text-[15px]" onClick={() => photoRef.current?.click()}>
          <Plus className="h-5 w-5" />新增收據
        </Button>
        {demoMode && receipts.some((r) => r.tripId === currentTripId) && (
          <Button variant="ghost" size="sm" className="mt-2 w-full text-slate-500" onClick={clearDemoData}>
            清空示範資料
          </Button>
        )}
      </Card>

      {uploading > 0 && (
        <p className="flex items-center gap-1.5 text-[11px] text-primary">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />正在辨識 {uploading} 張…
        </p>
      )}
      {!syncConfigured && (
        <Card className="p-4">
          <p className="text-[13px] font-medium">雲端同步（避免資料遺失）</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-500">
            還沒設定雲端，資料目前只在這台裝置。設定後用同一個 Email 登入，不同裝置也能看到同一份資料。
          </p>
        </Card>
      )}
      {syncConfigured && !authed && (
        <Card className="p-4">
          <p className="text-[13px] font-medium">登入後開始雲端同步</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-500">
            輸入 Email 收登入連結或驗證碼。同一個 Email 在不同裝置登入，就是同一份資料。
          </p>
          <div className="mt-3 space-y-2">
            <Input
              type="email"
              placeholder="你的 Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {codeSent && (
              <Input
                inputMode="numeric"
                placeholder="輸入 Email 裡的 6 位數驗證碼（選填）"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                disabled={authBusy || !email}
                onClick={async () => {
                  setAuthBusy(true); setError('');
                  const res = await signInWithEmail(email.trim());
                  setAuthBusy(false);
                  if (res.error) setError(res.error); else setCodeSent(true);
                }}
              >
                {codeSent ? '重寄' : '寄登入連結'}
              </Button>
              {codeSent && (
                <Button
                  className="flex-1"
                  disabled={authBusy || !email || !code}
                  onClick={async () => {
                    setAuthBusy(true); setError('');
                    const res = await verifyOtp(email.trim(), code.trim());
                    setAuthBusy(false);
                    if (res.error) setError(res.error);
                  }}
                >
                  用驗證碼登入
                </Button>
              )}
            </div>
            {codeSent && <p className="text-[10px] text-slate-500">請到 Email 點登入連結；若信裡有 6 位數驗證碼，也可以貼在這裡登入。</p>}
          </div>
        </Card>
      )}
      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700">
          <span className="min-w-0 flex-1">
            {error}
            {error.includes('GEMINI_API_KEY') && (
              <span className="mt-1 block text-red-600">請在專案資料夾建立 .env，填入 GEMINI_API_KEY=你的金鑰，然後重啟 npm run dev。</span>
            )}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="關閉錯誤訊息"
            className="h-5 w-5 shrink-0 text-red-700"
            onClick={() => setError('')}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      <div className="flex items-center gap-2 pt-2">
        <span className="text-[14px] font-semibold">收據列表</span>
        <span className="ml-auto text-[12px] text-slate-500 tabular-nums">{list.length} 筆</span>
      </div>

      {list.map((item) => (
        <ReceiptCard
          key={item.id}
          item={item}
          allItems={receipts}
          cards={cards}
          highlighted={highlightReceiptId === item.id}
          onUpdate={updateReceipt}
          onDelete={deleteReceipt}
          onEdit={openEditor}
        />
      ))}
    </div>
  );
}
