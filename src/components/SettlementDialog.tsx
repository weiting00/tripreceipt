import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { computeSplitBalances, partyLabel } from '@/logic/splitEngine';
import { useReceiptStore } from '@/store/useReceiptStore';
import type { SplitCurrency } from '@/types';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  currency: SplitCurrency;
  fromId?: string;
  toId?: string;
  amount?: number;
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function SettlementDialog({ open, onOpenChange, currency: initialCurrency, fromId, toId, amount }: Props) {
  const currentTripId = useReceiptStore((s) => s.currentTripId);
  const companions = useReceiptStore((s) => s.companions);
  const splitExpenses = useReceiptStore((s) => s.splitExpenses);
  const settlements = useReceiptStore((s) => s.settlements);
  const addSettlement = useReceiptStore((s) => s.addSettlement);

  const [currency, setCurrency] = useState<SplitCurrency>(initialCurrency);
  const [payer, setPayer] = useState('');
  const [receiver, setReceiver] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(today());
  const [error, setError] = useState('');

  const balances = computeSplitBalances(splitExpenses, settlements, currentTripId);
  const debtors = Object.entries(balances[currency]).filter(([, v]) => v < 0);
  const creditors = Object.entries(balances[currency]).filter(([, v]) => v > 0);

  useEffect(() => {
    if (!open) return;
    setCurrency(initialCurrency);
    setPayer(fromId ?? '');
    setReceiver(toId ?? '');
    setAmountStr(amount != null ? String(amount) : '');
    setDate(today());
    setError('');
  }, [open, initialCurrency, fromId, toId, amount]);

  const pickCurrency = (next: SplitCurrency) => {
    setCurrency(next);
    setPayer('');
    setReceiver('');
    setAmountStr('');
    setError('');
  };

  const save = () => {
    const n = Number(amountStr);
    if (!payer || !receiver || payer === receiver) { setError('請選擇付款與收款對象'); return; }
    if (!Number.isSafeInteger(n) || n <= 0) { setError('請輸入大於 0 的整數金額'); return; }
    const max = Math.min(-(balances[currency][payer] ?? 0), balances[currency][receiver] ?? 0);
    if (n > max) { setError('金額超過目前欠款'); return; }
    addSettlement({
      id: `set-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      tripId: currentTripId,
      currency,
      fromId: payer,
      toId: receiver,
      amount: n,
      date: date || today(),
      createdAt: new Date().toISOString(),
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>記一筆還款</DialogTitle>
        <div className="mt-4 space-y-4">
          <Tabs value={currency} onValueChange={(v) => pickCurrency(v as SplitCurrency)}>
            <TabsList className="p-0.5">
              <TabsTrigger value="JPY" className="px-2.5">¥ 日圓</TabsTrigger>
              <TabsTrigger value="TWD" className="px-2.5">NT$ 台幣</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="grid grid-cols-2 gap-3">
            <label className="block font-label text-label-lg text-on-surface-variant">誰付給誰
              <Select value={payer} onValueChange={setPayer}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="付款人" /></SelectTrigger>
                <SelectContent>
                  {debtors.map(([id]) => (
                    <SelectItem key={id} value={id}>{partyLabel(id, companions)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="block font-label text-label-lg text-on-surface-variant">收款人
              <Select value={receiver} onValueChange={setReceiver}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="收款人" /></SelectTrigger>
                <SelectContent>
                  {creditors.map(([id]) => (
                    <SelectItem key={id} value={id}>{partyLabel(id, companions)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>

          <label className="block font-label text-label-lg text-on-surface-variant">金額
            <Input
              className="mt-1"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={amountStr}
              onChange={(e) => { setAmountStr(e.target.value); setError(''); }}
            />
          </label>
          <label className="block font-label text-label-lg text-on-surface-variant">日期
            <Input className="mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          {error && <p className="text-[12px] text-danger">{error}</p>}
          <div className="flex gap-2 pb-[env(safe-area-inset-bottom)]">
            <Button className="flex-1" onClick={save}>記一筆還款</Button>
            <Button variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
