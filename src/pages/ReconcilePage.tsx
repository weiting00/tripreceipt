import { useMemo, useState } from 'react';
import { CalendarDays, Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { AddCardDialog } from '@/components/AddCardDialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ReceiptCard } from '@/components/ReceiptCard';
import { useReceiptStore } from '@/store/useReceiptStore';
import {
  appEstimateTwd,
  cardDccTwd,
  cardTotalJpy,
  computeAnomalies,
  differenceTwd,
  filterByPeriod,
  formatJpy,
  formatTwd,
  matchesPaymentFilter,
  sortByDateTime,
} from '@/logic/calcEngine';
import { CARD_BRANDS, cleanLast4, defaultCardName, normalizeBrand } from '@/logic/cardGrouping';
import { isMyReceipt } from '@/logic/splitEngine';
import type { PaymentType } from '@/types';

const NO_BRAND = '__no_brand__';

const paymentLabels: Record<PaymentType, string> = {
  CREDIT_CARD: '信用卡',
  IC_CARD: '交通卡',
  E_PAY: '電子支付',
  CASH: '現金',
  UNKNOWN: '未知',
};

export function ReconcilePage() {
  const {
    receipts, trips, currentTripId, cards, highlightReceiptId,
    paymentFilter, setPaymentFilter, subFilter, setSubFilter,
    periodStart, periodEnd, setPeriod,
    setStatementTwd, updateCard, deleteCard, setRate,
    updateReceipt, requestDeleteReceipt, setReviewMode, openEditor,
    startNewReceipt,
  } = useReceiptStore();

  const [configOpen, setConfigOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [rateOpen, setRateOpen] = useState(false);
  const [rateDraft, setRateDraft] = useState('');
  const [rateLoading, setRateLoading] = useState(false);
  const [cardNameDraft, setCardNameDraft] = useState('');
  const [cardBrandDraft, setCardBrandDraft] = useState(NO_BRAND);
  const [cardLast4Draft, setCardLast4Draft] = useState('');

  const trip = trips.find((t) => t.id === currentTripId);
  const tripItems = receipts.filter((r) => r.tripId === currentTripId && isMyReceipt(r));

  const derivedStart = tripItems.map((r) => r.date).filter((d): d is string => Boolean(d)).sort()[0] ?? trip?.startDate ?? null;
  const derivedEnd = tripItems.map((r) => r.date).filter((d): d is string => Boolean(d)).sort().slice(-1)[0] ?? trip?.endDate ?? null;
  const periodItems = filterByPeriod(tripItems, periodStart ?? derivedStart, periodEnd ?? derivedEnd);

  const anomalies = computeAnomalies(periodItems, currentTripId);
  const isCredit = paymentFilter === 'CREDIT_CARD';
  const isAll = paymentFilter === 'ALL';
  const activeCardId = isCredit && subFilter && subFilter !== 'none' ? subFilter : null;
  const card = cards.find((c) => c.id === activeCardId);
  const isUnassigned = isCredit && subFilter === 'none';

  const availablePaymentTypes = useMemo(() => {
    const set = new Set<PaymentType>();
    for (const r of tripItems) for (const p of r.payments) if (p.type !== 'UNKNOWN') set.add(p.type);
    const order: PaymentType[] = ['CREDIT_CARD', 'IC_CARD', 'E_PAY', 'CASH'];
    return order.filter((t) => set.has(t));
  }, [tripItems]);

  const subOptions = useMemo(() => {
    const options: { value: string; label: string }[] = [];
    if (isCredit) {
      let hasUnassigned = false;
      for (const r of tripItems) {
        for (const p of r.payments) {
          if (p.type !== 'CREDIT_CARD') continue;
          if (p.cardId) {
            if (!options.some((o) => o.value === p.cardId)) options.push({ value: p.cardId!, label: cards.find((c) => c.id === p.cardId)?.nickname || '未命名卡片' });
          } else hasUnassigned = true;
        }
      }
      for (const c of cards) { if (!options.some((o) => o.value === c.id)) options.push({ value: c.id, label: c.nickname || defaultCardName(c.brand, c.last4) }); }
      if (hasUnassigned) options.push({ value: 'none', label: '未分類' });
    } else if (!isAll) {
      for (const r of tripItems) {
        for (const p of r.payments) {
          if (p.type !== paymentFilter) continue;
          const name = p.providerName?.trim();
          if (name && !options.some((o) => o.value === name)) options.push({ value: name, label: name });
        }
      }
    }
    return options;
  }, [tripItems, isCredit, isAll, paymentFilter, cards]);

  const visibleItems = useMemo(() => sortByDateTime(periodItems.filter((r) =>
    matchesPaymentFilter(r, paymentFilter, subFilter))), [periodItems, paymentFilter, subFilter]);

  const unassignedJpy = useMemo(() => periodItems.reduce((sum, item) => {
    if (item.tripId !== currentTripId || item.dccTwd !== null) return sum;
    if (!item.payments.some((p) => p.type === 'CREDIT_CARD' && !p.cardId)) return sum;
    const pay = item.payments.find((p) => p.type === 'CREDIT_CARD' && !p.cardId);
    const amount = Math.abs(pay?.amountJpy || item.totalJpy || 0);
    return sum + (item.txType === 'REFUND' ? -amount : amount);
  }, 0), [periodItems, currentTripId]);
  const unassignedDcc = useMemo(() => periodItems.reduce((sum, item) => {
    if (item.tripId !== currentTripId || item.dccTwd === null) return sum;
    if (!item.payments.some((p) => p.type === 'CREDIT_CARD' && !p.cardId)) return sum;
    const amount = Math.abs(item.dccTwd);
    return sum + (item.txType === 'REFUND' ? -amount : amount);
  }, 0), [periodItems, currentTripId]);

  const filteredJpy = useMemo(() => visibleItems.reduce((sum, item) => {
    if (item.dccTwd !== null) return sum; // 台幣結帳另列 NT$，不混進日圓加總
    const amount = Math.abs(item.totalJpy ?? 0);
    return sum + (item.txType === 'REFUND' ? -amount : amount);
  }, 0), [visibleItems]);
  const filteredDccTwd = useMemo(() => visibleItems.reduce((sum, item) => {
    if (item.dccTwd === null) return sum;
    const amount = Math.abs(item.dccTwd);
    return sum + (item.txType === 'REFUND' ? -amount : amount);
  }, 0), [visibleItems]);

  const appJpy = activeCardId ? cardTotalJpy(periodItems, activeCardId, currentTripId) : isUnassigned ? unassignedJpy : filteredJpy;
  const dccTwd = activeCardId ? cardDccTwd(periodItems, activeCardId, currentTripId) : isUnassigned ? unassignedDcc : filteredDccTwd;
  const appTwd = activeCardId ? appEstimateTwd(periodItems, activeCardId, trip, card) : null;
  const statement = activeCardId ? card?.statementTwd[currentTripId] ?? 0 : 0;
  const diff = appTwd !== null ? differenceTwd(statement, appTwd) : null;

  const showSummary = activeCardId !== null || visibleItems.length > 0;
  const periodLabel = `${(periodStart ?? derivedStart) || '…'} – ${(periodEnd ?? derivedEnd) || '…'}`;

  const openConfig = () => {
    setCardNameDraft(card?.nickname ?? '');
    setCardBrandDraft(normalizeBrand(card?.brand) || NO_BRAND);
    setCardLast4Draft(card?.last4 ?? '');
    setConfigOpen(true);
  };

  const fetchLiveRate = async () => {
    setRateLoading(true);
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/JPY');
      const data = await res.json();
      const twd = data?.rates?.TWD;
      if (typeof twd === 'number' && twd > 0) setRateDraft(String(Number(twd.toFixed(4))));
    } catch {
      // 保留手動輸入
    } finally {
      setRateLoading(false);
    }
  };

  const openRate = () => {
    setRateDraft(trip?.jpyToTwd != null ? String(trip.jpyToTwd) : '');
    setRateOpen(true);
    void fetchLiveRate();
  };

  const saveRate = () => {
    const n = Number(rateDraft);
    setRate(currentTripId, rateDraft === '' || !Number.isFinite(n) || n <= 0 ? null : n);
    setRateOpen(false);
  };

  const saveCardGroup = () => {
    if (!activeCardId) return;
    const b = cardBrandDraft === NO_BRAND ? '' : normalizeBrand(cardBrandDraft);
    const l = cleanLast4(cardLast4Draft);
    updateCard(activeCardId, {
      nickname: cardNameDraft.trim() || defaultCardName(b, l),
      brand: b || '其他',
      last4: l,
    });
    setConfigOpen(false);
  };

  return (
    <div className="space-y-5 px-5 py-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[12px] text-slate-500">日期範圍</p>
          <p className="text-[12px] font-medium tabular-nums text-slate-700">{periodLabel}</p>
        </div>
        <Button variant="outline" size="sm" className="h-8" onClick={() => setDateOpen(true)}>
          <CalendarDays className="h-3.5 w-3.5" />日期
        </Button>
      </div>

      <Tabs value={paymentFilter} onValueChange={(v) => { setPaymentFilter(v as PaymentType | 'ALL'); setSubFilter(null); }}>
        <TabsList className="w-full flex-wrap justify-start">
          <TabsTrigger value="ALL">全部</TabsTrigger>
          {availablePaymentTypes.map((t) => (
            <TabsTrigger key={t} value={t}>{paymentLabels[t]}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isCredit && (
        <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <Button
            variant={!subFilter ? 'default' : 'outline'}
            size="sm"
            className={`shrink-0 rounded-full px-3 ${!subFilter ? '' : 'border-transparent bg-slate-100 text-slate-600'}`}
            onClick={() => setSubFilter(null)}
          >
            全部
          </Button>
          {subOptions.map((opt) => (
            <Button
              key={opt.value}
              variant={subFilter === opt.value ? 'default' : 'outline'}
              size="sm"
              className={`shrink-0 rounded-full px-3 tabular-nums ${
                subFilter === opt.value ? '' : 'border-transparent bg-slate-100 text-slate-600'
              }`}
              onClick={() => setSubFilter(opt.value)}
            >
              {opt.label}
              {activeCardId && subFilter === opt.value && (
                <span
                  role="button"
                  aria-label="編輯卡片分組"
                  className="ml-1 inline-flex"
                  onClick={(e) => { e.stopPropagation(); openConfig(); }}
                >
                  <Pencil className="h-3 w-3" />
                </span>
              )}
            </Button>
          ))}
          <AddCardDialog onAdd={(id) => setSubFilter(id)} />
        </div>
      )}

      <div>
        {showSummary && (
          <div className="mt-2 space-y-2">
            {activeCardId ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <label className="block text-[12px] font-medium text-slate-600">帳單金額 (NT$)
                  <Input
                    className="mt-1 bg-white text-sm font-semibold tabular-nums"
                    inputMode="numeric"
                    value={statement || ''}
                    onChange={(e) => setStatementTwd(activeCardId, currentTripId, Number(e.target.value) || 0)}
                    placeholder="0"
                  />
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div className="min-w-0 rounded-lg bg-white px-2.5 py-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[12px] text-slate-500">明細加總</p>
                      <p className="text-base font-semibold tabular-nums text-primary">{appTwd === null ? '—' : formatTwd(appTwd)}</p>
                    </div>
                    <p className="mt-0.5 text-[12px] tabular-nums text-slate-400">{formatJpy(appJpy)}</p>
                    <div className="mt-1 flex items-center gap-1 text-[12px] text-slate-400">
                      <span>匯率 1 JPY = {trip?.jpyToTwd ?? '—'} TWD</span>
                      <button type="button" className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="編輯匯率" onClick={openRate}>
                        <Pencil className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="min-w-0 rounded-lg bg-white px-2.5 py-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[12px] text-slate-500">差額</p>
                      <p className={`text-base font-semibold tabular-nums ${diff === 0 ? 'text-success' : 'text-warn'}`}>
                        {diff === null ? '—' : formatTwd(Math.abs(diff))}
                      </p>
                    </div>
                  </div>
                </div>
                {dccTwd !== 0 && <p className="mt-2 text-[12px] text-slate-400">含台幣結帳 {formatTwd(dccTwd)}</p>}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[12px] text-slate-500">明細加總</p>
                  <p className="text-base font-semibold tabular-nums text-slate-800">{formatJpy(appJpy)}</p>
                </div>
                {dccTwd !== 0 && <p className="mt-1 text-[12px] text-slate-400">含台幣結帳 {formatTwd(dccTwd)}</p>}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          className="h-11 text-[14px]"
          onClick={() => setReviewMode(true)}
        >
          逐筆比對
          {anomalies.length > 0 && <span className="ml-1 rounded-full bg-warn-soft px-1.5 text-[12px] text-warn">{anomalies.length}</span>}
        </Button>
        <Button className="h-11 text-[14px]" onClick={() => startNewReceipt(activeCardId)}>
          <Plus className="h-4 w-4" />新增明細
        </Button>
      </div>

      <div className="space-y-2">
        {visibleItems.length === 0 && (
          <Card><CardContent className="p-5 text-center text-[13px] text-slate-500">這個範圍沒有明細</CardContent></Card>
        )}
        {visibleItems.map((item) => (
          <ReceiptCard
            key={item.id}
            item={item}
            allItems={visibleItems}
            cards={cards}
            mode="reconcile"
            highlighted={highlightReceiptId === item.id}
            onEdit={(id) => openEditor(id)}
            onDelete={(id) => requestDeleteReceipt(id)}
            onUpdate={updateReceipt}
          />
        ))}
      </div>

      <Dialog open={rateOpen} onOpenChange={setRateOpen}>
        <DialogContent>
          <DialogTitle>匯率</DialogTitle>
          <div className="mt-4 space-y-3">
            <label className="block text-[12px] font-medium text-slate-500">1 JPY = ? TWD
              <Input
                className="mt-1"
                inputMode="decimal"
                placeholder="例如 0.2150"
                value={rateDraft}
                onChange={(e) => setRateDraft(e.target.value)}
              />
            </label>
            <div className="flex items-center justify-between gap-2 text-[12px] text-slate-500">
              <span>{rateLoading ? '正在取得即時匯率…' : '已嘗試帶入即時匯率，可手動修改'}</span>
              <button type="button" className="shrink-0 text-primary underline-offset-2 hover:underline" onClick={() => void fetchLiveRate()}>重新取得</button>
            </div>
          </div>
          <div className="sticky bottom-0 -mx-5 -mb-5 mt-5 flex gap-2 border-t border-slate-100 bg-white px-5 pb-5 pt-3">
            <Button variant="outline" className="flex-1" onClick={() => setRateOpen(false)}>取消</Button>
            <Button className="flex-1" onClick={saveRate}>完成</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={configOpen} onOpenChange={setConfigOpen}>
        <DialogContent>
          <DialogTitle>編輯卡片分組</DialogTitle>
          {activeCardId && (
            <div className="mt-4 space-y-3">
              <label className="block text-[12px] font-medium text-slate-500">卡別
                <Select value={cardBrandDraft} onValueChange={setCardBrandDraft}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="選擇卡別" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_BRAND}>未辨識</SelectItem>
                    {CARD_BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                  </SelectContent>
                </Select>
              </label>
              <label className="block text-[12px] font-medium text-slate-500">卡號末四碼
                <Input
                  className="mt-1"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="例如 4821"
                  value={cardLast4Draft}
                  onChange={(e) => setCardLast4Draft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                />
              </label>
              <label className="block text-[12px] font-medium text-slate-500">卡片名稱
                <Input
                  className="mt-1"
                  placeholder={card ? `${normalizeBrand(card.brand) || ''} ${card.last4 ?? ''}`.trim() || '例如：玉山 Mastercard' : '例如：玉山 Mastercard'}
                  value={cardNameDraft}
                  onChange={(e) => setCardNameDraft(e.target.value)}
                />
              </label>
            </div>
          )}

          {activeCardId && (
            <Button
              variant="outline"
              className="mt-4 w-full border-danger/20 text-danger hover:bg-danger-soft"
              onClick={() => {
                if (!window.confirm('刪除此分組？分組內收據會保留，但會變成未分類。')) return;
                deleteCard(activeCardId);
                setConfigOpen(false);
              }}
            >
              刪除此分組
            </Button>
          )}

          <div className="sticky bottom-0 -mx-5 -mb-5 mt-5 flex gap-2 border-t border-slate-100 bg-white px-5 pb-5 pt-3">
            <Button variant="outline" className="flex-1" onClick={() => setConfigOpen(false)}>取消</Button>
            <Button className="flex-1" onClick={saveCardGroup}>完成</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={dateOpen} onOpenChange={setDateOpen}>
        <DialogContent>
          <DialogTitle>日期範圍</DialogTitle>
          <div className="mt-4 space-y-3">
            <label className="block text-[12px] font-medium text-slate-500">開始日
              <Input className="mt-1" type="date" value={periodStart ?? derivedStart ?? ''} onChange={(e) => setPeriod(e.target.value || null, periodEnd ?? derivedEnd ?? null)} />
            </label>
            <label className="block text-[12px] font-medium text-slate-500">結束日
              <Input className="mt-1" type="date" value={periodEnd ?? derivedEnd ?? ''} onChange={(e) => setPeriod(periodStart ?? derivedStart ?? null, e.target.value || null)} />
            </label>
          </div>
          <div className="sticky bottom-0 -mx-5 -mb-5 mt-5 flex gap-2 border-t border-slate-100 bg-white px-5 pb-5 pt-3">
            <Button variant="outline" className="flex-1" onClick={() => { setPeriod(null, null); setDateOpen(false); }}>清除</Button>
            <Button className="flex-1" onClick={() => setDateOpen(false)}>完成</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
