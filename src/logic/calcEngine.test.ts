import { describe, expect, it } from 'vitest';
import {
  appEstimateTwd,
  cardDccTwd,
  cardTotalJpy,
  computeAnomalies,
  differenceTwd,
  filterByPeriod,
  isDuplicate,
  matchesPaymentFilter,
  receiptDisplayAmount,
  sortByDateTime,
} from './calcEngine';
import type { ReceiptItem, Trip, Card } from '@/types';

const trip: Trip = { id: 't', name: 'T', startDate: '2026-01-01', endDate: '2026-01-02', jpyToTwd: 0.22 };
const card: Card = {
  id: 'c', brand: 'VISA', nickname: 'c', last4: '1234', feeRate: 0.015,
  statementTwd: { t: 1000 },
  statementCycle: { t: { start: '2026-01-01', end: '2026-01-31' } },
};

const item = (o: Partial<ReceiptItem> & { id: string }): ReceiptItem => ({
  tripId: 't', imageId: null, source: 'OCR', status: 'PARSED', txType: 'PURCHASE',
  date: '2026-01-01', time: '10:00', merchantRaw: 'STORE', merchantZh: '店', summaryZh: '',
  totalJpy: 1000, dccTwd: null,
  payments: [{ type: 'CREDIT_CARD', cardId: 'c', printedLast4: '1234', amountJpy: 1000 }],
  confidence: 'HIGH', ocrConfirmed: true, manuallyEdited: false, reviewed: false,
  ...o,
});

describe('calcEngine', () => {
  it('卡片日圓總額含退款負數、忽略非該卡', () => {
    const items = [
      item({ id: '1' }),
      item({ id: '2', txType: 'REFUND', totalJpy: 200, payments: [{ type: 'CREDIT_CARD', cardId: 'c', printedLast4: '1234', amountJpy: 200 }] }),
      item({ id: '4', payments: [{ type: 'IC_CARD', cardId: null, printedLast4: null, amountJpy: 5000 }] }),
    ];
    expect(cardTotalJpy(items, 'c', 't')).toBe(800);
  });

  it('差額（台幣）= 帳單台幣 − App 台幣估算', () => {
    expect(differenceTwd(1000, 800)).toBe(200);
  });

  it('App 台幣估算 = 日圓換算（含手續費）+ DCC 台幣', () => {
    const items = [
      item({ id: '1' }),
      item({ id: '2', dccTwd: 500, totalJpy: null }),
    ];
    expect(cardDccTwd(items, 'c', 't')).toBe(500);
    expect(appEstimateTwd(items, 'c', trip, card)).toBe(723); // 1000*0.22*1.015=223 + 500
  });

  it('單筆顯示：日圓用 ¥，台幣結帳用 NT$，退款帶負號', () => {
    expect(receiptDisplayAmount(item({ id: 'jpy', totalJpy: 1200 }))).toBe('¥1,200');
    expect(receiptDisplayAmount(item({ id: 'dcc', totalJpy: null, dccTwd: 500 }))).toBe('NT$500');
    expect(receiptDisplayAmount(item({ id: 'refund', txType: 'REFUND', dccTwd: 500, totalJpy: null }))).toBe('NT$-500');
  });

  it('目前分類決定逐筆比對明細，不自動選卡', () => {
    const visa = item({ id: 'visa', payments: [{ type: 'CREDIT_CARD', cardId: 'c', printedLast4: '1234', amountJpy: 1000 }] });
    const unassigned = item({ id: 'unassigned', payments: [{ type: 'CREDIT_CARD', cardId: null, printedLast4: null, amountJpy: 800 }] });
    const suica = item({ id: 'suica', payments: [{ type: 'IC_CARD', cardId: null, printedLast4: null, providerName: 'Suica', amountJpy: 300 }] });

    expect(matchesPaymentFilter(visa, 'CREDIT_CARD', 'c')).toBe(true);
    expect(matchesPaymentFilter(visa, 'CREDIT_CARD', 'none')).toBe(false);
    expect(matchesPaymentFilter(unassigned, 'CREDIT_CARD', 'none')).toBe(true);
    expect(matchesPaymentFilter(suica, 'IC_CARD', 'Suica')).toBe(true);
    expect(matchesPaymentFilter(suica, 'IC_CARD', '其他')).toBe(false);
    expect([visa, unassigned, suica].filter((r) => matchesPaymentFilter(r, 'ALL', null))).toHaveLength(3);
  });

  it('帳單週期只留區間內的明細，日期未知者保留', () => {
    const items = [
      item({ id: '1', date: '2026-01-01' }),
      item({ id: '2', date: '2026-01-15' }),
      item({ id: '3', date: null }),
    ];
    expect(filterByPeriod(items, '2026-01-01', '2026-01-10').map((i) => i.id)).toEqual(['1', '3']);
  });

  it('帳單週期只填起日或迄日也生效', () => {
    const items = [
      item({ id: '1', date: '2026-01-01' }),
      item({ id: '2', date: '2026-01-15' }),
    ];
    expect(filterByPeriod(items, '2026-01-10', null).map((i) => i.id)).toEqual(['2']);
    expect(filterByPeriod(items, null, '2026-01-10').map((i) => i.id)).toEqual(['1']);
  });

  it('疑似重複：同日同額同店名且時間相差 <= 5 分鐘', () => {
    const a = item({ id: 'a' });
    expect(isDuplicate(a, item({ id: 'b', time: '10:03' }))).toBe(true);
    expect(isDuplicate(a, item({ id: 'c', time: '10:30' }))).toBe(false);
  });

  it('異常即時計算含低信心、缺卡別，但 DCC 不算異常', () => {
    const items = [
      item({ id: 'a', confidence: 'LOW', ocrConfirmed: false }),
      item({ id: 'b', payments: [{ type: 'UNKNOWN', cardId: null, printedLast4: null, amountJpy: 1000 }] }),
      item({ id: 'c', dccTwd: 220 }),
    ];
    const kinds = computeAnomalies(items, 't').map((a) => a.kind);
    expect(kinds).toContain('LOW_CONFIDENCE');
    expect(kinds).toContain('MISSING_CARD');
    expect(kinds).not.toContain('DCC');
  });

  it('手動補齊並儲存的收據不再算異常，不是靠「已確認」標記', () => {
    const items = [
      item({ id: 'a', confidence: 'LOW', ocrConfirmed: false }),
      item({ id: 'b', date: '2026-01-02', confidence: 'LOW', ocrConfirmed: true, reviewed: false }),
    ];
    expect(computeAnomalies(items, 't').map((a) => a.receiptId)).toEqual(['a']);
  });

  it('標為已確認不會掩蓋仍然缺資料的收據', () => {
    const items = [item({ id: 'a', status: 'FAILED', reviewed: true })];
    expect(computeAnomalies(items, 't').map((a) => a.kind)).toEqual(['FAILED']);
  });

  it('明細排序：日期新的在上面，同一天時間晚的在上面', () => {
    const items = [
      item({ id: 'old', date: '2026-01-01', time: '10:00' }),
      item({ id: 'new', date: '2026-01-03', time: '09:00' }),
      item({ id: 'same-day-late', date: '2026-01-03', time: '18:30' }),
    ];
    expect(sortByDateTime(items).map((i) => i.id)).toEqual(['same-day-late', 'new', 'old']);
  });

  it('沒有日期的收據排在最後面', () => {
    const items = [
      item({ id: 'undated', date: null }),
      item({ id: 'old', date: '2026-01-01', time: '10:00' }),
      item({ id: 'new', date: '2026-01-03', time: '09:00' }),
    ];
    expect(sortByDateTime(items).map((i) => i.id)).toEqual(['new', 'old', 'undated']);
  });
});
