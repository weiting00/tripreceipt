import { useMemo, useRef, useState } from 'react';
import { ImagePlus, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CompanionDialog } from '@/components/CompanionDialog';
import { ImportReceiptDialog } from '@/components/ImportReceiptDialog';
import { SettlementDialog } from '@/components/SettlementDialog';
import { SplitExpenseDialog } from '@/components/SplitExpenseDialog';
import {
  ME,
  SPLIT_CURRENCIES,
  computeSplitBalances,
  formatSplitAmount,
  partyLabel,
  simplifyDebts,
} from '@/logic/splitEngine';
import { useReceiptStore } from '@/store/useReceiptStore';
import { useReceiptUpload } from '@/hooks/useReceiptUpload';
import type { ReceiptItem, SplitCurrency, SplitExpense, SplitMode } from '@/types';

const modeLabels: Record<SplitMode, string> = {
  EQUAL: '均分',
  EXACT: '自訂金額',
  PERCENT: '百分比',
  SHARES: '份數',
};

const currencyLabels: Record<SplitCurrency, string> = {
  JPY: '¥ 日圓',
  TWD: 'NT$ 台幣',
};

interface SettlementDefaults {
  currency: SplitCurrency;
  fromId?: string;
  toId?: string;
  amount?: number;
}

export function SplitPage() {
  const currentTripId = useReceiptStore((s) => s.currentTripId);
  const companions = useReceiptStore((s) => s.companions);
  const splitExpenses = useReceiptStore((s) => s.splitExpenses);
  const settlements = useReceiptStore((s) => s.settlements);
  const deleteSplitExpense = useReceiptStore((s) => s.deleteSplitExpense);
  const deleteSettlement = useReceiptStore((s) => s.deleteSettlement);

  const [expenseOpen, setExpenseOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<SplitExpense | null>(null);
  const [sourceReceipt, setSourceReceipt] = useState<ReceiptItem | null>(null);
  const [companionOpen, setCompanionOpen] = useState(false);
  const [settlementOpen, setSettlementOpen] = useState(false);
  const [settlementDefaults, setSettlementDefaults] = useState<SettlementDefaults>({ currency: 'JPY' });
  const photoRef = useRef<HTMLInputElement>(null);
  const { uploading, error, setError, handleFiles } = useReceiptUpload();

  const tripExpenses = useMemo(
    () => splitExpenses
      .filter((e) => e.tripId === currentTripId)
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || b.createdAt.localeCompare(a.createdAt)),
    [splitExpenses, currentTripId],
  );
  const tripSettlements = useMemo(
    () => settlements
      .filter((s) => s.tripId === currentTripId)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [settlements, currentTripId],
  );
  const balances = useMemo(
    () => computeSplitBalances(splitExpenses, settlements, currentTripId),
    [splitExpenses, settlements, currentTripId],
  );

  const myLines = SPLIT_CURRENCIES
    .map((cur) => ({ cur, v: balances[cur][ME] ?? 0 }))
    .filter((x) => x.v !== 0);

  const openNew = () => { setEditing(null); setSourceReceipt(null); setExpenseOpen(true); };
  const openPick = () => { photoRef.current?.click(); };
  const openEdit = (e: SplitExpense) => { setEditing(e); setSourceReceipt(null); setExpenseOpen(true); };
  const openSettlement = (defaults: SettlementDefaults) => {
    setSettlementDefaults(defaults);
    setSettlementOpen(true);
  };

  return (
    <div className="space-y-5 px-5 py-5">
      <div className="flex items-center gap-2">
        <h1 className="font-display text-[24px] font-semibold leading-8">分帳</h1>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCompanionOpen(true)}>旅伴</Button>
          <Button size="sm" onClick={openNew}>新增分帳</Button>
        </div>
      </div>

      <Card className="space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {myLines.length === 0 ? (
            <p className="font-display text-[24px] font-semibold text-primary">已結清</p>
          ) : myLines.map(({ cur, v }) => (
            <p key={cur} className="font-display text-[24px] font-semibold tabular-nums text-primary">
              {v > 0 ? '我該收' : '我該付'} {formatSplitAmount(cur, Math.abs(v))}
            </p>
          ))}
        </div>

        {SPLIT_CURRENCIES.map((cur) => {
          const bal = balances[cur];
          const entries = Object.entries(bal).filter(([, v]) => v !== 0);
          if (entries.length === 0) return null;
          const transfers = simplifyDebts(bal);
          return (
            <div key={cur} className="space-y-3 border-t border-slate-100 pt-3">
              <p className="text-[14px] font-semibold text-primary">{currencyLabels[cur]}</p>
              <Card className="divide-y divide-slate-100">
                {entries.map(([id, v]) => (
                  <div key={id} className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                    <span className="truncate">{partyLabel(id, companions)}</span>
                    <span className={v > 0 ? 'font-medium tabular-nums text-success' : 'font-medium tabular-nums text-danger'}>
                      {v > 0 ? '該收' : '該付'} {formatSplitAmount(cur, Math.abs(v))}
                    </span>
                  </div>
                ))}
              </Card>

              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-medium text-slate-500">建議還款</p>
                <Button size="sm" onClick={() => openSettlement({ currency: cur })}>記一筆還款</Button>
              </div>
              {transfers.length > 0 && (
                <Card className="divide-y divide-slate-100">
                  {transfers.map((t) => (
                    <div key={`${t.fromId}-${t.toId}`} className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13px]">
                      <span className="min-w-0 truncate">
                        {partyLabel(t.fromId, companions)} → {partyLabel(t.toId, companions)}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="font-semibold tabular-nums">{formatSplitAmount(cur, t.amount)}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openSettlement({ currency: cur, fromId: t.fromId, toId: t.toId, amount: t.amount })}
                        >
                          記一筆
                        </Button>
                      </div>
                    </div>
                  ))}
                </Card>
              )}

              {tripSettlements.some((s) => s.currency === cur) && (
                <p className="text-[12px] font-medium text-slate-500">還款紀錄</p>
              )}
              {tripSettlements.filter((s) => s.currency === cur).map((s) => (
                <Card key={s.id} className="flex items-center gap-2 px-4 py-2.5 text-[13px]">
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{partyLabel(s.fromId, companions)} → {partyLabel(s.toId, companions)}</p>
                    <p className="text-[12px] text-slate-500 tabular-nums">{s.date}</p>
                  </div>
                  <span className="font-semibold tabular-nums">{formatSplitAmount(cur, s.amount)}</span>
                  <Button variant="ghost" size="icon" className="text-danger" aria-label="刪除還款紀錄" onClick={() => deleteSettlement(s.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </Card>
              ))}
            </div>
          );
        })}
      </Card>

      <div className="space-y-3">
        <input
          ref={photoRef}
          type="file"
          accept="image/*,.heic,.heif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            void handleFiles([file], (ids) => {
              const receipt = useReceiptStore.getState().receipts.find((r) => r.id === ids[0]);
              if (receipt) { setEditing(null); setSourceReceipt(receipt); setExpenseOpen(true); }
            });
          }}
        />
        <Card className="space-y-2 p-4">
          <Button className="h-12 w-full text-[15px]" onClick={openPick}>
            <Plus className="h-5 w-5" />拍收據
          </Button>
          <Button variant="outline" className="h-12 w-full text-[15px]" onClick={() => setImportOpen(true)}>
            <ImagePlus className="h-5 w-5" />導入收據
          </Button>
        </Card>
        {uploading > 0 && (
          <p className="flex items-center gap-1.5 text-[12px] text-primary">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />正在辨識 {uploading} 張…
          </p>
        )}
        {error && <p className="text-[12px] text-danger">{error}</p>}
        {tripExpenses.length === 0 && <p className="text-[12px] text-slate-500">還沒有分帳</p>}
        {tripExpenses.map((e) => (
          <Card key={e.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 flex-1 text-[14px] font-medium">{e.title}</p>
              <p className="shrink-0 text-[16px] font-semibold tabular-nums text-primary">
                {formatSplitAmount(e.currency, e.amount)}
              </p>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-slate-500">
              <Badge variant="neutral">{modeLabels[e.splitMode]}</Badge>
              <span>{partyLabel(e.paidBy, companions)} 付</span>
              {e.date && <span className="tabular-nums">{e.date}</span>}
              <div className="ml-auto flex items-center">
                <Button variant="ghost" size="icon" aria-label={`編輯 ${e.title}`} onClick={() => openEdit(e)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="text-danger" aria-label={`刪除 ${e.title}`} onClick={() => deleteSplitExpense(e.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <CompanionDialog open={companionOpen} onOpenChange={setCompanionOpen} />
      <ImportReceiptDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onSelect={(r) => { setEditing(null); setSourceReceipt(r); setExpenseOpen(true); }}
      />
      <SplitExpenseDialog
        open={expenseOpen}
        onOpenChange={(v) => { setExpenseOpen(v); if (!v) setSourceReceipt(null); }}
        expense={editing}
        sourceReceipt={sourceReceipt}
        onNeedCompanion={() => setCompanionOpen(true)}
      />
      <SettlementDialog open={settlementOpen} onOpenChange={setSettlementOpen} {...settlementDefaults} />
    </div>
  );
}
