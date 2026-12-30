import type { Card, Companion, ReceiptItem, SettlementRecord, SplitCurrency, SplitExpense, Trip } from '@/types';
import { estimateTwd, formatJpy, formatTwd } from './calcEngine';

export const ME = 'me';
export const SPLIT_CURRENCIES: SplitCurrency[] = ['JPY', 'TWD'];

/** 個人對帳只列我付的收據；舊資料沒有 paidBy 時視為我付。 */
export function isMyReceipt(receipt: Pick<ReceiptItem, 'paidBy'>): boolean {
  return (receipt.paidBy ?? ME) === ME;
}

export interface DebtTransfer {
  fromId: string;
  toId: string;
  amount: number;
}

export type BalanceMap = Record<SplitCurrency, Record<string, number>>;

export function formatSplitAmount(currency: SplitCurrency, amount: number): string {
  return currency === 'JPY' ? formatJpy(amount) : formatTwd(amount);
}

export function partyLabel(id: string, companions: Companion[]): string {
  if (id === ME) return '我';
  return companions.find((c) => c.id === id)?.name ?? '已移除旅伴';
}

/** 整數分配（最大餘數法）：Σ parts 必等於 total，平手依較早權重先得。 */
export function allocate(total: number, weights: number[]): number[] {
  if (!Number.isSafeInteger(total) || total < 0) throw new Error('金額須為非負整數');
  if (weights.length === 0 || weights.some((w) => !Number.isSafeInteger(w) || w < 0)) {
    throw new Error('權重須為非負整數');
  }
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) throw new Error('權重總和須大於 0');
  const parts = weights.map((w) => Math.floor((total * w) / sum));
  const remainders = weights.map((w) => (total * w) % sum);
  let left = total - parts.reduce((a, b) => a + b, 0);
  const order = weights.map((_, i) => i).sort((a, b) => remainders[b] - remainders[a] || a - b);
  for (let k = 0; k < order.length && left > 0; k++) {
    parts[order[k]] += 1;
    left -= 1;
  }
  return parts;
}

/** 回傳每人應分攤金額；資料不合法時回傳 null。 */
export function computeShares(expense: SplitExpense): Record<string, number> | null {
  const participants = expense.participants;
  if (participants.length === 0 || new Set(participants).size !== participants.length) return null;
  if (!Number.isSafeInteger(expense.amount) || expense.amount < 0) return null;

  let weights: number[];
  if (expense.splitMode === 'EQUAL') {
    weights = participants.map(() => 1);
  } else {
    const raw = expense.weights;
    if (!raw) return null;
    const vals = participants.map((p) => raw[p]);
    if (vals.some((v) => !Number.isSafeInteger(v) || (v as number) < 0)) return null;
    weights = vals as number[];
    const sum = weights.reduce((a, b) => a + b, 0);
    if (expense.splitMode === 'EXACT' && sum !== expense.amount) return null;
    if (expense.splitMode === 'PERCENT' && sum !== 10000) return null;
    if (expense.splitMode === 'SHARES' && sum <= 0) return null;
  }

  const parts = allocate(expense.amount, weights);
  const shares: Record<string, number> = {};
  participants.forEach((p, i) => { shares[p] = parts[i]; });
  return shares;
}

/** 正＝該收、負＝該付；JPY 與 TWD 各自加總為 0，不跨幣相加。 */
export function computeSplitBalances(
  expenses: SplitExpense[],
  settlements: SettlementRecord[],
  tripId: string,
): BalanceMap {
  const balances: BalanceMap = { JPY: {}, TWD: {} };
  const add = (currency: SplitCurrency, id: string, delta: number) => {
    balances[currency][id] = (balances[currency][id] ?? 0) + delta;
  };

  for (const e of expenses) {
    if (e.tripId !== tripId) continue;
    const shares = computeShares(e);
    if (!shares) continue;
    add(e.currency, e.paidBy, 0);
    for (const [id, share] of Object.entries(shares)) {
      add(e.currency, id, id === e.paidBy ? e.amount - share : -share);
    }
  }

  for (const s of settlements) {
    if (s.tripId !== tripId) continue;
    if (s.fromId === s.toId || !Number.isSafeInteger(s.amount) || s.amount <= 0) continue;
    add(s.currency, s.fromId, s.amount);
    add(s.currency, s.toId, -s.amount);
  }

  return balances;
}

/** 最大債權人 vs 最大債務人 greedy：最多 n−1 筆；非精確最少筆數（NP-hard）。 */
export function simplifyDebts(balance: Record<string, number>): DebtTransfer[] {
  let creditors = Object.entries(balance)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  let debtors = Object.entries(balance)
    .filter(([, v]) => v < 0)
    .map(([id, v]) => [id, -v] as [string, number])
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const out: DebtTransfer[] = [];
  while (creditors.length > 0 && debtors.length > 0) {
    const [toId, credit] = creditors[0];
    const [fromId, debt] = debtors[0];
    const amount = Math.min(credit, debt);
    out.push({ fromId, toId, amount });
    creditors[0] = [toId, credit - amount];
    debtors[0] = [fromId, debt - amount];
    creditors = creditors.filter(([, v]) => v > 0);
    debtors = debtors.filter(([, v]) => v > 0);
  }
  return out;
}

/** 與對帳頁同一換算公式：日圓 × 帳本匯率 ×（1＋卡片手續費），四捨五入至整元。 */
export function estimateSplitTwd(jpy: number, trip: Trip | undefined, card?: Card): number | null {
  return estimateTwd(jpy, trip, card);
}
