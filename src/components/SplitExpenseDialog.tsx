import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { estimateSplitTwd, formatSplitAmount, ME, partyLabel } from '@/logic/splitEngine';
import { AmountSyncDialog } from '@/components/AmountSyncDialog';
import { useReceiptStore } from '@/store/useReceiptStore';
import type { ReceiptItem, SplitCurrency, SplitExpense, SplitMode } from '@/types';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  expense: SplitExpense | null;
  sourceReceipt?: ReceiptItem | null;
  onNeedCompanion?: () => void;
}

const modeLabels: Record<SplitMode, string> = {
  EQUAL: '均分',
  EXACT: '自訂金額',
  PERCENT: '百分比',
  SHARES: '份數',
};

const weightLabels: Record<Exclude<SplitMode, 'EQUAL'>, string> = {
  EXACT: '金額',
  PERCENT: '百分比',
  SHARES: '份數',
};

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function SplitExpenseDialog({ open, onOpenChange, expense, sourceReceipt, onNeedCompanion }: Props) {
  const currentTripId = useReceiptStore((s) => s.currentTripId);
  const trips = useReceiptStore((s) => s.trips);
  const companions = useReceiptStore((s) => s.companions);
  const receipts = useReceiptStore((s) => s.receipts);
  const cards = useReceiptStore((s) => s.cards);
  const addSplitExpense = useReceiptStore((s) => s.addSplitExpense);
  const updateSplitExpense = useReceiptStore((s) => s.updateSplitExpense);
  const updateReceipt = useReceiptStore((s) => s.updateReceipt);

  const [title, setTitle] = useState('');
  const [currency, setCurrency] = useState<SplitCurrency>('JPY');
  const [amountStr, setAmountStr] = useState('');
  const [baseJpy, setBaseJpy] = useState('');
  const [paidBy, setPaidBy] = useState<string>(ME);
  const [splitMode, setSplitMode] = useState<SplitMode>('EQUAL');
  const [participants, setParticipants] = useState<string[]>([ME]);
  const [weightStr, setWeightStr] = useState<Record<string, string>>({});
  const [date, setDate] = useState(today());
  const [error, setError] = useState('');
  const [awaitingCompanion, setAwaitingCompanion] = useState(false);
  const [syncPrompt, setSyncPrompt] = useState<{
    currency: SplitCurrency;
    receiptAmount: number;
    splitAmount: number;
    commit: (syncReceipt: boolean) => void;
  } | null>(null);
  const paidByRef = useRef<HTMLButtonElement>(null);

  const trip = trips.find((t) => t.id === currentTripId);
  const tripCompanions = companions.filter((c) => c.tripId === currentTripId);
  const activeCompanionIds = tripCompanions.filter((c) => !c.archived).map((c) => c.id);
  const parties = [ME, ...tripCompanions.map((c) => c.id)];
  const linkedReceipt = (expense?.sourceReceiptId ?? sourceReceipt?.id)
    ? receipts.find((r) => r.id === (expense?.sourceReceiptId ?? sourceReceipt?.id))
    : undefined;
  const cardId = linkedReceipt?.payments.find((p) => p.type === 'CREDIT_CARD' && p.cardId)?.cardId;
  const card = cardId ? cards.find((c) => c.id === cardId) : undefined;

  useEffect(() => {
    if (!open) return;
    setError('');
    if (expense) {
      setTitle(expense.title);
      setCurrency(expense.currency);
      setAmountStr(String(expense.amount));
      setBaseJpy(expense.currency === 'JPY' ? String(expense.amount) : '');
      setPaidBy(expense.paidBy);
      setSplitMode(expense.splitMode);
      setParticipants(expense.participants);
      const w: Record<string, string> = {};
      for (const [k, v] of Object.entries(expense.weights ?? {})) {
        w[k] = expense.splitMode === 'PERCENT' ? String(v / 100) : String(v);
      }
      setWeightStr(w);
      setDate(expense.date ?? '');
    } else if (sourceReceipt) {
      const isDcc = sourceReceipt.dccTwd !== null;
      const recognized = sourceReceipt.status !== 'FAILED' && sourceReceipt.merchantZh !== '辨識中…';
      setTitle(recognized ? sourceReceipt.merchantZh || sourceReceipt.merchantRaw : '');
      setCurrency(isDcc ? 'TWD' : 'JPY');
      const amt = isDcc ? sourceReceipt.dccTwd : sourceReceipt.totalJpy;
      setAmountStr(amt !== null ? String(amt) : '');
      setBaseJpy(sourceReceipt.totalJpy !== null ? String(sourceReceipt.totalJpy) : '');
      setPaidBy(ME);
      setSplitMode('EQUAL');
      setParticipants([ME, ...activeCompanionIds]);
      setWeightStr({});
      setDate(sourceReceipt.date ?? today());
    } else {
      setTitle('');
      setCurrency('JPY');
      setAmountStr('');
      setBaseJpy('');
      setPaidBy(ME);
      setSplitMode('EQUAL');
      setParticipants([ME, ...activeCompanionIds]);
      setWeightStr({});
      setDate(today());
    }
    requestAnimationFrame(() => paidByRef.current?.focus());
  }, [open, expense?.id, sourceReceipt?.id]);

  // 加完旅伴回到同一對話窗：補進參與分攤，保留已預填欄位與已選的「誰付的」。
  const activeCompanionsKey = activeCompanionIds.join(',');
  useEffect(() => {
    if (!awaitingCompanion || !activeCompanionsKey) return;
    const ids = activeCompanionsKey.split(',');
    setParticipants((prev) => [...new Set([...prev, ...ids])]);
    setAwaitingCompanion(false);
  }, [awaitingCompanion, activeCompanionsKey]);

  const convertToTwd = (jpyText: string): string => {
    const jpy = Number(jpyText);
    if (!Number.isSafeInteger(jpy) || jpy <= 0) return '';
    const twd = estimateSplitTwd(jpy, trip, card);
    return twd === null ? '' : String(twd);
  };

  const switchCurrency = (next: SplitCurrency) => {
    if (next === currency) return;
    if (next === 'TWD') {
      const jpy = currency === 'JPY' ? amountStr : baseJpy;
      setAmountStr(convertToTwd(jpy));
    } else if (currency === 'TWD') {
      setAmountStr(baseJpy);
    }
    setCurrency(next);
    setError('');
  };

  const toggleParticipant = (id: string) => {
    setParticipants((prev) => prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]);
    setError('');
  };

  const save = () => {
    const amount = Number(amountStr);
    if (!title.trim()) { setError('請輸入項目名稱'); return; }
    if (!Number.isSafeInteger(amount) || amount <= 0) { setError('請輸入大於 0 的整數金額'); return; }
    if (participants.length === 0) { setError('請選擇至少一位參與者'); return; }

    let weights: Record<string, number> | undefined;
    if (splitMode !== 'EQUAL') {
      const w: Record<string, number> = {};
      for (const p of participants) {
        const raw = (weightStr[p] ?? '').trim();
        const n = splitMode === 'PERCENT' ? Math.round(Number(raw) * 100) : Number(raw);
        if (raw === '' || !Number.isSafeInteger(n) || n < 0) {
          setError('分攤數值須為非負整數');
          return;
        }
        w[p] = n;
      }
      const sum = Object.values(w).reduce((a, b) => a + b, 0);
      if (splitMode === 'EXACT' && sum !== amount) { setError('自訂金額加總須等於總金額'); return; }
      if (splitMode === 'PERCENT' && sum !== 10000) { setError('百分比加總須為 100'); return; }
      if (splitMode === 'SHARES' && sum <= 0) { setError('份數總和須大於 0'); return; }
      weights = w;
    }

    if (activeCompanionIds.length === 0) {
      setAwaitingCompanion(true);
      onNeedCompanion?.();
      return;
    }

    const sourceReceiptId = expense?.sourceReceiptId ?? sourceReceipt?.id ?? null;
    const record: SplitExpense = {
      id: expense?.id ?? `split-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      tripId: currentTripId,
      title: title.trim(),
      currency,
      amount,
      paidBy,
      splitMode,
      participants,
      weights,
      date: date || null,
      sourceReceiptId,
      createdAt: expense?.createdAt ?? new Date().toISOString(),
    };
    const commit = (syncReceipt: boolean) => {
      if (expense) updateSplitExpense(expense.id, record);
      else addSplitExpense(record);
      // 同一份收據決定是否進個人對帳；沒照片的手動分帳不影響收據。
      if (sourceReceiptId) {
        const patch: Partial<ReceiptItem> = syncReceipt
          ? { paidBy, ...(linkedCurrency === 'JPY' ? { totalJpy: amount } : { dccTwd: amount }) }
          : { paidBy };
        updateReceipt(sourceReceiptId, patch);
      }
      setSyncPrompt(null);
      onOpenChange(false);
    };

    const linkedCurrency = expense?.currency ?? currency;
    const linkedAmount = linkedReceipt
      ? (linkedCurrency === 'JPY' ? linkedReceipt.totalJpy : linkedReceipt.dccTwd)
      : null;
    if (expense && sourceReceiptId && typeof linkedAmount === 'number'
      && amount !== linkedAmount && amount !== expense.amount) {
      setSyncPrompt({
        currency: linkedCurrency,
        receiptAmount: linkedAmount,
        splitAmount: amount,
        commit,
      });
      return;
    }
    commit(false);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{expense ? '編輯分帳' : '新增分帳'}</DialogTitle>
        <div className="mt-4 space-y-4">
          <label className="block font-label text-label-lg text-on-surface-variant">項目
            <Input className="mt-1" value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} placeholder="例如 拉麵" />
          </label>

          <div>
            <p className="font-label text-label-lg text-on-surface-variant">幣別與金額</p>
            <Tabs value={currency} onValueChange={(v) => switchCurrency(v as SplitCurrency)} className="mt-1">
              <TabsList className="p-0.5">
                <TabsTrigger value="JPY" className="px-2.5">¥ 日圓</TabsTrigger>
                <TabsTrigger value="TWD" className="px-2.5">NT$ 台幣</TabsTrigger>
              </TabsList>
            </Tabs>
            <Input
              className="mt-2"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={amountStr}
              onChange={(e) => {
                setAmountStr(e.target.value);
                if (currency === 'JPY') setBaseJpy(e.target.value);
                setError('');
              }}
              placeholder={currency === 'JPY' ? '整數圓' : '整數元'}
            />
            {currency === 'TWD' && trip?.jpyToTwd != null && Number(baseJpy) > 0 && (
              <Button variant="outline" size="sm" className="mt-2" onClick={() => setAmountStr(convertToTwd(baseJpy))}>
                用帳本匯率換算
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block font-label text-label-lg text-on-surface-variant">誰付的
              <Select value={paidBy} onValueChange={setPaidBy}>
                <SelectTrigger ref={paidByRef} className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {parties.map((id) => <SelectItem key={id} value={id}>{partyLabel(id, companions)}</SelectItem>)}
                </SelectContent>
              </Select>
            </label>
            <label className="block font-label text-label-lg text-on-surface-variant">怎麼分
              <Select value={splitMode} onValueChange={(v) => { setSplitMode(v as SplitMode); setError(''); }}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(modeLabels) as SplitMode[]).map((m) => (
                    <SelectItem key={m} value={m}>{modeLabels[m]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>

          <div>
            <p className="font-label text-label-lg text-on-surface-variant">參與分攤</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {parties.map((id) => {
                const active = participants.includes(id);
                return (
                  <Button
                    key={id}
                    type="button"
                    variant={active ? 'default' : 'outline'}
                    size="sm"
                    className="min-w-[44px]"
                    aria-pressed={active}
                    onClick={() => toggleParticipant(id)}
                  >
                    {partyLabel(id, companions)}
                  </Button>
                );
              })}
            </div>
          </div>

          {splitMode !== 'EQUAL' && (
            <div className="space-y-2">
              <p className="font-label text-label-lg text-on-surface-variant">{weightLabels[splitMode]}</p>
              {participants.map((id) => (
                <label key={id} className="flex items-center gap-2 text-[12px]">
                  <span className="w-20 shrink-0 truncate">{partyLabel(id, companions)}</span>
                  <Input
                    className="flex-1"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={splitMode === 'PERCENT' ? '0.01' : 1}
                    value={weightStr[id] ?? ''}
                    onChange={(e) => { setWeightStr((prev) => ({ ...prev, [id]: e.target.value })); setError(''); }}
                  />
                </label>
              ))}
            </div>
          )}

          <label className="block font-label text-label-lg text-on-surface-variant">日期
            <Input className="mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          {error && <p className="text-[12px] text-danger">{error}</p>}
          <div className="flex gap-2 pb-[env(safe-area-inset-bottom)]">
            <Button className="flex-1" onClick={save}>{expense ? '儲存修改' : '新增分帳'}</Button>
            <Button variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    <AmountSyncDialog
      open={syncPrompt !== null}
      onOpenChange={(v) => { if (!v) setSyncPrompt(null); }}
      receiptAmount={syncPrompt ? formatSplitAmount(syncPrompt.currency, syncPrompt.receiptAmount) : ''}
      splitAmount={syncPrompt ? formatSplitAmount(syncPrompt.currency, syncPrompt.splitAmount) : ''}
      onOnlyThis={() => syncPrompt?.commit(false)}
      onBoth={() => syncPrompt?.commit(true)}
    />
    </>
  );
}
