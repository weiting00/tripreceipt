import { describe, expect, it } from 'vitest';
import type { SettlementRecord, SplitExpense } from '@/types';
import {
  ME,
  allocate,
  computeShares,
  computeSplitBalances,
  estimateSplitTwd,
  isMyReceipt,
  partyLabel,
  simplifyDebts,
} from './splitEngine';

const expense = (patch: Partial<SplitExpense> = {}): SplitExpense => ({
  id: 'e1',
  tripId: 't1',
  title: '晚餐',
  currency: 'JPY',
  amount: 1000,
  paidBy: ME,
  splitMode: 'EQUAL',
  participants: [ME, 'a', 'b'],
  date: '2026-12-20',
  createdAt: '2026-12-20T00:00:00Z',
  ...patch,
});

describe('allocate', () => {
  it('平分保留總額，餘數依順序分配', () => {
    expect(allocate(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(allocate(25000, [1, 1, 1])).toEqual([8334, 8333, 8333]);
  });

  it('按比例分配、零權重不拿餘數、平手依較早索引', () => {
    expect(allocate(1000, [50, 30, 20])).toEqual([500, 300, 200]);
    expect(allocate(5, [3, 0, 7])).toEqual([2, 0, 3]);
    expect(allocate(1, [0, 1, 1])).toEqual([0, 1, 0]);
    expect(allocate(5, [1, 1])).toEqual([3, 2]);
  });

  it('非法輸入拋錯', () => {
    expect(() => allocate(-1, [1])).toThrow();
    expect(() => allocate(1.5, [1])).toThrow();
    expect(() => allocate(10, [0, 0])).toThrow();
  });
});

describe('computeShares', () => {
  it('四種分攤方式', () => {
    expect(computeShares(expense())).toEqual({ [ME]: 334, a: 333, b: 333 });
    expect(computeShares(expense({ splitMode: 'EXACT', amount: 900, weights: { [ME]: 500, a: 300, b: 100 } })))
      .toEqual({ [ME]: 500, a: 300, b: 100 });
    expect(computeShares(expense({ splitMode: 'PERCENT', weights: { [ME]: 5000, a: 3000, b: 2000 } })))
      .toEqual({ [ME]: 500, a: 300, b: 200 });
    expect(computeShares(expense({ splitMode: 'SHARES', weights: { [ME]: 2, a: 1, b: 1 } })))
      .toEqual({ [ME]: 500, a: 250, b: 250 });
  });

  it('不合法的分攤回傳 null', () => {
    expect(computeShares(expense({ splitMode: 'EXACT', weights: { [ME]: 100, a: 100, b: 100 } }))).toBeNull();
    expect(computeShares(expense({ splitMode: 'PERCENT', weights: { [ME]: 5000, a: 3000, b: 1000 } }))).toBeNull();
    expect(computeShares(expense({ splitMode: 'SHARES', weights: { [ME]: 0, a: 0, b: 0 } }))).toBeNull();
    expect(computeShares(expense({ participants: [] }))).toBeNull();
    expect(computeShares(expense({ participants: [ME, ME] }))).toBeNull();
  });
});

describe('computeSplitBalances / simplifyDebts', () => {
  it('同幣別分帳與還款，總和為 0', () => {
    const e = expense({ amount: 3000 });
    const s: SettlementRecord = {
      id: 's1', tripId: 't1', currency: 'JPY', fromId: 'a', toId: ME, amount: 1000,
      date: '2026-12-21', createdAt: '2026-12-21T00:00:00Z',
    };
    const b = computeSplitBalances([e], [s], 't1');
    expect(b.JPY).toEqual({ [ME]: 1000, a: 0, b: -1000 });
    expect(Object.values(b.JPY).reduce((x, y) => x + y, 0)).toBe(0);
    expect(b.TWD).toEqual({});
  });

  it('JPY 與 TWD 各自獨立，不跨幣相加', () => {
    const jpy = expense({ amount: 1000 });
    const twd = expense({ id: 'e2', currency: 'TWD', amount: 300, paidBy: 'a', participants: [ME, 'a'] });
    const b = computeSplitBalances([jpy, twd], [], 't1');
    expect(Object.values(b.JPY).reduce((x, y) => x + y, 0)).toBe(0);
    expect(Object.values(b.TWD).reduce((x, y) => x + y, 0)).toBe(0);
    expect(b.JPY[ME]).toBe(666);
    expect(b.TWD[ME]).toBe(-150);
  });

  it('建議還款清零餘額且不超過 n−1 筆', () => {
    const e1 = expense({ id: 'e1', amount: 9000, paidBy: ME, participants: [ME, 'a', 'b', 'c'] });
    const e2 = expense({ id: 'e2', amount: 6000, paidBy: 'a', participants: [ME, 'a', 'b', 'c'] });
    const balance = computeSplitBalances([e1, e2], [], 't1').JPY;
    const transfers = simplifyDebts(balance);
    expect(transfers.length).toBeLessThanOrEqual(3);
    const next = { ...balance };
    for (const t of transfers) {
      next[t.fromId] = (next[t.fromId] ?? 0) + t.amount;
      next[t.toId] = (next[t.toId] ?? 0) - t.amount;
    }
    expect(Object.values(next).every((v) => v === 0)).toBe(true);
  });
});

describe('helpers', () => {
  it('換算公式與對帳頁一致', () => {
    expect(estimateSplitTwd(
      1000,
      { id: 't1', name: 't', startDate: '', endDate: '', jpyToTwd: 0.25 },
      { id: 'c1', brand: 'VISA', last4: '4821', nickname: 'VISA 4821', feeRate: 0.015, statementTwd: {}, statementCycle: {} },
    )).toBe(254);
    expect(estimateSplitTwd(1000, { id: 't1', name: 't', startDate: '', endDate: '', jpyToTwd: null }))
      .toBeNull();
  });

  it('顯示名稱', () => {
    expect(partyLabel(ME, [])).toBe('我');
    expect(partyLabel('c1', [{ id: 'c1', tripId: 't1', name: '小明', createdAt: '' }])).toBe('小明');
    expect(partyLabel('x', [])).toBe('已移除旅伴');
  });

  it('個人對帳只列我付的收據（舊資料視為我付）', () => {
    expect(isMyReceipt({})).toBe(true);
    expect(isMyReceipt({ paidBy: ME })).toBe(true);
    expect(isMyReceipt({ paidBy: 'c1' })).toBe(false);
  });
});
