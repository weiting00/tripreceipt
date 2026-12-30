import { useMemo, useState } from 'react';
import { CalendarDays, Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { AddCardDialog } from '@/components/AddCardDialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ReceiptCard, StatusBadges, paymentSummary } from '@/components/ReceiptCard';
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
  receiptDisplayAmount,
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

  const filterChips = useMemo(() => {
    type Chip = { key: string; label: string; payment: PaymentType | 'ALL'; sub: string | null };
    const chips: Chip[] = [{ key: 'all', label: '全部支付', payment: 'ALL', sub: null }];

    const creditCards = new Map<string, string>();
    let hasUnassigned = false;
    for (const r of tripItems) {
      for (const p of r.payments) {
        if (p.type !== 'CREDIT_CARD') continue;
        if (p.cardId) {
          if (!creditCards.has(p.cardId)) {
            creditCards.set(p.cardId, cards.find((c) => c.id === p.cardId)?.nickname || defaultCardName(p.providerName ?? '', p.printedLast4) || '信用卡');
          }
        } else hasUnassigned = true;
      }
    }
    for (const c of cards) {
      if (!creditCards.has(c.id)) creditCards.set(c.id, c.nickname || defaultCardName(c.brand, c.last4));
    }
    if (creditCards.size + (hasUnassigned ? 1 : 0) > 1) {
      chips.push({ key: 'credit', label: paymentLabels.CREDIT_CARD, payment: 'CREDIT_CARD', sub: null });
    }
    for (const [id, label] of creditCards) chips.push({ key: `card-${id}`, label, payment: 'CREDIT_CARD', sub: id });
    if (hasUnassigned) chips.push({ key: 'unassigned', label: '未分類', payment: 'CREDIT_CARD', sub: 'none' });

    const otherOrder: PaymentType[] = ['IC_CARD', 'E_PAY', 'CASH'];
    for (const t of otherOrder) {
      if (!availablePaymentTypes.includes(t)) continue;
      chips.push({ key: t, label: paymentLabels[t], payment: t, sub: null });
      const providers: string[] = [];
      for (const r of tripItems) {
        for (const p of r.payments) {
          const name = p.providerName?.trim();
          if (p.type === t && name && !providers.includes(name)) providers.push(name);
        }
      }
      for (const prov of providers) chips.push({ key: `${t}-${prov}`, label: prov, payment: t, sub: prov });
    }
    return chips;
  }, [tripItems, cards, availablePaymentTypes]);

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
          <p className="font-label text-label-sm text-on-surface-variant">日期範圍</p>
          <p className="font-label text-label-sm font-medium tabular-nums text-on-surface">{periodLabel}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setDateOpen(true)}>
          <CalendarDays className="h-3.5 w-3.5" />日期
        </Button>
      </div>

      <section className="flex items-center gap-2 overflow-x-auto pb-0.5" role="group" aria-label="支付方式篩選">
        {filterChips.map((chip) => {
          const selected = paymentFilter === chip.payment && (subFilter ?? null) === chip.sub;
          const isActiveCard = selected && chip.payment === 'CREDIT_CARD' && !!chip.sub;
          const pillTone = selected
            ? 'bg-primary-container text-on-primary-container'
            : 'bg-surface text-on-surface-variant';
          if (isActiveCard) {
            return (
              <div key={chip.key} className="relative inline-flex min-h-[44px] shrink-0 items-center">
                <span className={`pointer-events-none absolute inset-x-0 top-1/2 h-8 -translate-y-1/2 rounded-full ${pillTone}`} aria-hidden="true" />
                <button
                  type="button"
                  aria-pressed={selected}
                  className="relative inline-flex min-h-[44px] items-center rounded-l-full pl-3 pr-1 font-label text-label-sm font-medium tabular-nums text-on-primary-container"
                  onClick={() => { setPaymentFilter(chip.payment); setSubFilter(chip.sub); }}
                >
                  {chip.label}
                </button>
                <button
                  type="button"
                  aria-label="編輯卡片分組"
                  className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-full pr-1 text-on-primary-container"
                  onClick={openConfig}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          }
          return (
            <button
              key={chip.key}
              type="button"
              aria-pressed={selected}
              className="inline-flex min-h-[44px] shrink-0 items-center rounded-full px-0.5"
              onClick={() => { setPaymentFilter(chip.payment); setSubFilter(chip.sub); }}
            >
              <span className={`inline-flex items-center rounded-full px-3 py-1.5 font-label text-label-sm font-medium tabular-nums ${pillTone}`}>
                {chip.label}
              </span>
            </button>
          );
        })}
        <AddCardDialog onAdd={(id) => { setPaymentFilter('CREDIT_CARD'); setSubFilter(id); }} />
      </section>

      {showSummary && (
        <section className="rounded-lg bg-tertiary-container p-5 text-on-tertiary-container">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[14px] font-bold">明細總金額</p>
            <p className="font-mono text-[24px] font-bold leading-[30px] tracking-[-0.5px] tabular-nums">{formatJpy(appJpy)}</p>
          </div>
          {!activeCardId && dccTwd !== 0 && (
            <p className="mt-1 text-[12px] tabular-nums text-on-tertiary-container/80">含台幣結帳 {formatTwd(dccTwd)}</p>
          )}
          {activeCardId && (
            <div className="mt-4 space-y-2">
              <label className="block text-[12px] font-medium">帳單金額 (NT$)
                <Input
                  className="mt-1 bg-surface-container-lowest text-sm font-semibold tabular-nums"
                  inputMode="numeric"
                  value={statement || ''}
                  onChange={(e) => setStatementTwd(activeCardId, currentTripId, Number(e.target.value) || 0)}
                  placeholder="0"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0 rounded-lg bg-surface-container-lowest px-2.5 py-2 text-on-surface">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[12px] text-on-surface-variant">明細換算</p>
                    <p className="text-base font-semibold tabular-nums text-primary">{appTwd === null ? '—' : formatTwd(appTwd)}</p>
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-[12px] text-on-surface-variant">
                    <span>匯率 1 JPY = {trip?.jpyToTwd ?? '—'} TWD</span>
                    <button type="button" className="inline-flex h-5 w-5 items-center justify-center rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface" aria-label="編輯匯率" onClick={openRate}>
                      <Pencil className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="min-w-0 rounded-lg bg-surface-container-lowest px-2.5 py-2 text-on-surface">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[12px] text-on-surface-variant">差額</p>
                    <p className={`text-base font-semibold tabular-nums ${diff === 0 ? 'text-success' : 'text-warn'}`}>
                      {diff === null ? '—' : formatTwd(Math.abs(diff))}
                    </p>
                  </div>
                </div>
              </div>
              {dccTwd !== 0 && <p className="text-[12px] text-on-tertiary-container/80">含台幣結帳 {formatTwd(dccTwd)}</p>}
            </div>
          )}
        </section>
      )}

      <section className="grid grid-cols-2 gap-2" aria-label="對帳操作">
        <Button
          variant="secondary"
          className="h-11 text-[14px]"
          onClick={() => setReviewMode(true)}
        >
          逐筆比對
          {anomalies.length > 0 && <span className="ml-1 rounded-full bg-warn-soft px-1.5 text-[12px] text-warn">{anomalies.length}</span>}
        </Button>
        <Button className="h-11 text-[14px]" onClick={() => startNewReceipt(activeCardId)}>
          <Plus className="h-4 w-4" />新增明細
        </Button>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-bold text-on-surface">收據明細</h2>
          <span className="text-[12px] text-on-surface-variant tabular-nums">{visibleItems.length}筆</span>
        </div>

        {visibleItems.length === 0 && (
          <Card><CardContent className="p-5 text-center text-[13px] text-on-surface-variant">這個範圍沒有明細</CardContent></Card>
        )}

        <div className="flex flex-col gap-2">
          {visibleItems.map((item) => {
            const badges = StatusBadges({ item, allItems: visibleItems, highlighted: highlightReceiptId === item.id });
            const payLabel = paymentSummary(item, cards);
            const edit = (id: string) => openEditor(id);
            return (
              <Card
                key={item.id}
                className="overflow-hidden scroll-mt-3 border-transparent shadow-none"
                onClick={() => edit(item.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); edit(item.id); } }}
              >
                <CardContent className="flex items-stretch justify-between gap-4 p-4">
                  <div className="flex min-w-0 flex-col gap-1">
                    <h3 className="truncate text-[16px] font-bold text-on-surface">{item.merchantZh || item.merchantRaw || '未辨識'}</h3>
                    <p className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                      {item.date ?? '----'} {item.time ?? ''}
                    </p>
                    {payLabel && (
                      <div className="pt-0.5">
                        <span className="inline-flex rounded-full bg-mushikuriiro-container px-2 py-0.5 text-[12px] font-semibold text-on-surface">
                          {payLabel}
                        </span>
                      </div>
                    )}
                    {badges && <div className="mt-1 flex flex-wrap gap-1">{badges}</div>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end justify-between gap-1">
                    <span className="font-mono text-[14px] font-medium text-on-surface tabular-nums">
                      {receiptDisplayAmount(item)}
                    </span>
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-on-surface-variant" aria-hidden="true">
                      <Pencil className="h-4 w-4" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <Dialog open={rateOpen} onOpenChange={setRateOpen}>
        <DialogContent>
          <DialogTitle>匯率</DialogTitle>
          <div className="mt-4 space-y-3">
            <label className="block text-[12px] font-medium text-on-surface-variant">1 JPY = ? TWD
              <Input
                className="mt-1"
                inputMode="decimal"
                placeholder="例如 0.2150"
                value={rateDraft}
                onChange={(e) => setRateDraft(e.target.value)}
              />
            </label>
            <div className="flex items-center justify-between gap-2 text-[12px] text-on-surface-variant">
              <span>{rateLoading ? '正在取得即時匯率…' : '已嘗試帶入即時匯率，可手動修改'}</span>
              <button type="button" className="inline-flex h-11 shrink-0 items-center text-primary underline-offset-2 hover:underline" onClick={() => void fetchLiveRate()}>重新取得</button>
            </div>
          </div>
          <div className="sticky bottom-0 -mx-5 -mb-5 mt-5 flex gap-2 border-t border-surface-container-low bg-surface-container-lowest px-5 pb-5 pt-3">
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
              <label className="block text-[12px] font-medium text-on-surface-variant">卡別
                <Select value={cardBrandDraft} onValueChange={setCardBrandDraft}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="選擇卡別" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_BRAND}>未辨識</SelectItem>
                    {CARD_BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                  </SelectContent>
                </Select>
              </label>
              <label className="block text-[12px] font-medium text-on-surface-variant">卡號末四碼
                <Input
                  className="mt-1"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="例如 4821"
                  value={cardLast4Draft}
                  onChange={(e) => setCardLast4Draft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                />
              </label>
              <label className="block text-[12px] font-medium text-on-surface-variant">卡片名稱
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

          <div className="sticky bottom-0 -mx-5 -mb-5 mt-5 flex gap-2 border-t border-surface-container-low bg-surface-container-lowest px-5 pb-5 pt-3">
            <Button variant="outline" className="flex-1" onClick={() => setConfigOpen(false)}>取消</Button>
            <Button className="flex-1" onClick={saveCardGroup}>完成</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={dateOpen} onOpenChange={setDateOpen}>
        <DialogContent>
          <DialogTitle>日期範圍</DialogTitle>
          <div className="mt-4 space-y-3">
            <label className="block text-[12px] font-medium text-on-surface-variant">開始日
              <Input className="mt-1" type="date" value={periodStart ?? derivedStart ?? ''} onChange={(e) => setPeriod(e.target.value || null, periodEnd ?? derivedEnd ?? null)} />
            </label>
            <label className="block text-[12px] font-medium text-on-surface-variant">結束日
              <Input className="mt-1" type="date" value={periodEnd ?? derivedEnd ?? ''} onChange={(e) => setPeriod(periodStart ?? derivedStart ?? null, e.target.value || null)} />
            </label>
          </div>
          <div className="sticky bottom-0 -mx-5 -mb-5 mt-5 flex gap-2 border-t border-surface-container-low bg-surface-container-lowest px-5 pb-5 pt-3">
            <Button variant="outline" className="flex-1" onClick={() => { setPeriod(null, null); setDateOpen(false); }}>清除</Button>
            <Button className="flex-1" onClick={() => setDateOpen(false)}>完成</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
