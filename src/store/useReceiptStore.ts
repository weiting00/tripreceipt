import { create } from 'zustand';
import type { Card, Companion, PaymentType, ReceiptItem, SettlementRecord, SplitCurrency, SplitExpense, Trip } from '@/types';
import { ME } from '@/logic/splitEngine';
import { deleteImage } from '@/services/storageService';
import type { PersistedState } from '@/services/storageService';
import { cleanLast4, defaultCardName, findCardByIdentity, normalizeBrand } from '@/logic/cardGrouping';

export type TabKey = 'receipts' | 'reconcile' | 'anomalies' | 'split';

function newReceiptId(): string {
  return `r-${typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

interface ReceiptState {
  trips: Trip[];
  cards: Card[];
  receipts: ReceiptItem[];
  companions: Companion[];
  splitExpenses: SplitExpense[];
  settlements: SettlementRecord[];
  currentTripId: string;
  activeTab: TabKey;
  selectedCardId: string;
  paymentFilter: PaymentType | 'ALL';
  subFilter: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  editingReceiptId: string | null;
  /** 新增明細的空白草稿；未儲存前不進本機/雲端，離開就直接丟棄。 */
  newReceiptDraft: ReceiptItem | null;
  /** 暫時性 UI 狀態：剛更新過的收據，不進本機保存也不進雲端同步。 */
  highlightReceiptId: string | null;
  markRecent: (id: string | null) => void;
  reviewMode: boolean;
  reviewReturnTab: TabKey | null;
  accountOpen: boolean;
  setAccountOpen: (open: boolean) => void;
  hydrated: boolean;
  demoMode: boolean;

  hydrate: (persisted: PersistedState | undefined) => void;
  replaceAll: (persisted: PersistedState) => void;
  setActiveTab: (tab: TabKey) => void;
  openEditor: (id: string) => void;
  startNewReceipt: (cardId?: string | null) => string;
  /** 直接把空白草稿存成正式明細；補上遺漏的路徑/卡片正規化。 */
  saveNewReceipt: (patch: Partial<ReceiptItem>) => void;
  closeEditor: () => void;
  setCurrentTrip: (id: string) => void;
  setSelectedCard: (id: string) => void;
  setPaymentFilter: (filter: PaymentType | 'ALL') => void;
  setSubFilter: (value: string | null) => void;
  setPeriod: (start: string | null, end: string | null) => void;
  setReviewMode: (on: boolean) => void;
  addTrip: (trip: Trip) => void;
  updateTrip: (id: string, patch: Partial<Trip>) => void;
  deleteTrip: (id: string) => void;
  addCard: (card: Card) => void;
  updateCard: (id: string, patch: Partial<Card>) => void;
  deleteCard: (id: string) => void;
  /** 用「卡別 + 卡號」找到或建立卡片，並把使用者取的名字記下來。 */
  saveCard: (brand: string, last4: string | null, nickname: string) => string;
  setStatementTwd: (cardId: string, tripId: string, value: number) => void;
  setStatementCycle: (cardId: string, tripId: string, start: string, end: string) => void;
  setRate: (tripId: string, rate: number | null) => void;
  updateReceipt: (id: string, patch: Partial<ReceiptItem>) => void;
  /** 已連結收據／分帳金額分歧時先問使用者，不自動覆蓋（暫態，不入同步）。 */
  pendingAmountSync: {
    receiptId: string;
    splitId: string;
    currency: SplitCurrency;
    receiptAmount: number;
    splitAmount: number;
    patch: Partial<ReceiptItem>;
  } | null;
  requestReceiptUpdate: (id: string, patch: Partial<ReceiptItem>) => void;
  resolveReceiptAmountSync: (updateSplit: boolean) => void;
  dismissReceiptAmountSync: () => void;
  /** 刪收據時若已連結分帳，先問使用者是否連分帳一起刪（暫態，不入同步）。 */
  pendingReceiptDelete: {
    receiptId: string;
    splitIds: string[];
    title: string;
  } | null;
  requestDeleteReceipt: (id: string) => void;
  resolveReceiptDelete: (deleteSplits: boolean) => void;
  dismissReceiptDelete: () => void;
  addReceipt: (item: ReceiptItem) => void;
  addReceipts: (items: ReceiptItem[]) => void;
  setReceiptStatus: (id: string, status: ReceiptItem['status']) => void;
  replaceReceipt: (id: string, item: ReceiptItem) => void;
  deleteReceipt: (id: string) => void;
  clearDemoData: () => void;
  reviewReceipt: (id: string) => void;

  addCompanion: (tripId: string, name: string) => void;
  setCompanionArchived: (id: string, archived: boolean) => void;
  deleteCompanion: (id: string) => void;
  addSplitExpense: (expense: SplitExpense) => void;
  updateSplitExpense: (id: string, patch: Partial<SplitExpense>) => void;
  deleteSplitExpense: (id: string) => void;
  addSettlement: (settlement: SettlementRecord) => void;
  deleteSettlement: (id: string) => void;
  /** 一鍵複製本旅程全部已掃描收據；依 sourceReceiptId 去重，回傳新增筆數。 */
  copyReceiptsToSplits: (tripId: string) => number;
}

const defaultTripId = 'trip-1';

const defaultTrips: Trip[] = [
  { id: defaultTripId, name: '我的旅程', startDate: '', endDate: '', jpyToTwd: null },
];

const defaultCards: Card[] = [];

function ensureCardForPayment(
  cards: Card[],
  payment: { cardId: string | null; printedLast4: string | null; providerName?: string | null; brand?: string | null },
): { cards: Card[]; cardId: string | null } {
  const last4 = cleanLast4(payment.printedLast4);
  const brand = normalizeBrand(payment.brand ?? payment.providerName);

  // 使用者選過的分組優先，不被 AI 或舊號碼覆蓋。
  const chosen = cards.find((c) => c.id === payment.cardId);
  if (chosen) {
    const needBrand = !chosen.brand && brand;
    const needLast4 = !chosen.last4 && last4;
    if (!needBrand && !needLast4) return { cards, cardId: chosen.id };
    return {
      cards: cards.map((c) => c.id === chosen.id ? {
        ...c,
        brand: needBrand ? brand : c.brand,
        last4: needLast4 ? last4 : c.last4,
      } : c),
      cardId: chosen.id,
    };
  }

  // 只有「卡別＋末四碼」都符合才自動歸組；否則歸類未分類（不猜、不建空卡）。
  if (!brand || !last4) return { cards, cardId: null };

  // 同一個「卡別 + 卡號」永遠回到同一張卡；使用者取過的名字不會被改。
  const found = findCardByIdentity(cards, brand, last4);
  if (found) {
    const needBrand = !found.brand && brand;
    const needLast4 = !found.last4 && last4;
    if (!needBrand && !needLast4) return { cards, cardId: found.id };
    return {
      cards: cards.map((c) => c.id === found.id ? {
        ...c,
        brand: needBrand ? brand : c.brand,
        last4: needLast4 ? last4 : c.last4,
      } : c),
      cardId: found.id,
    };
  }

  const id = `card-${Date.now().toString(36)}-${last4.slice(-4)}`;
  const next: Card = {
    id,
    brand,
    last4,
    nickname: defaultCardName(brand, last4),
    feeRate: 0.015,
    statementTwd: {},
    statementCycle: {},
  };
  return { cards: [...cards, next], cardId: id };
}

function normalizeReceiptCards(receipt: ReceiptItem, cards: Card[]): { receipt: ReceiptItem; cards: Card[] } {
  let nextCards = cards;
  let changed = false;
  const payments = receipt.payments.map((p) => {
    if (p.type !== 'CREDIT_CARD') {
      const cleaned = cleanLast4(p.printedLast4);
      if (cleaned !== (p.printedLast4 ?? null)) { changed = true; return { ...p, printedLast4: cleaned }; }
      return p;
    }
    const safeLast4 = cleanLast4(p.printedLast4);
    const normalizedBrand = normalizeBrand(p.providerName)
      || nextCards.find((c) => c.id === p.cardId)?.brand
      || null;
    let base = p;
    if (safeLast4 !== (p.printedLast4 ?? null)) base = { ...base, printedLast4: safeLast4 };
    if (normalizedBrand && normalizedBrand !== (p.providerName ?? null)) base = { ...base, providerName: normalizedBrand };
    const res = ensureCardForPayment(nextCards, base);
    nextCards = res.cards;
    const linked = res.cardId ? nextCards.find((c) => c.id === res.cardId) : null;
    let next = base;
    if (res.cardId && res.cardId !== base.cardId) next = { ...next, cardId: res.cardId };
    // 只補卡別，不補末四碼：同一卡片名稱可能對應多個卡號（含虛擬卡）。
    if (linked?.brand && !next.providerName) next = { ...next, providerName: linked.brand };
    if (next !== p) changed = true;
    if (res.cards !== cards) changed = true;
    return next;
  });
  if (!changed) return { receipt, cards };
  return { receipt: { ...receipt, payments }, cards: nextCards };
}

const demoReceiptIds = new Set(['r1','r2','r3','r4','r5','r6','r7','r8','r9','r10','r11','r12','r13']);
const demoTripId = 'trip-demo-2026';
const demoCardIds = new Set(['card-jcb', 'card-visa']);

const defaultState = () => ({
  trips: defaultTrips,
  cards: defaultCards,
  receipts: [] as ReceiptItem[],
  companions: [] as Companion[],
  splitExpenses: [] as SplitExpense[],
  settlements: [] as SettlementRecord[],
  currentTripId: defaultTripId,
  selectedCardId: '',
});

export const useReceiptStore = create<ReceiptState>((set, get) => ({
  trips: defaultTrips,
  cards: defaultCards,
  receipts: [],
  companions: [],
  splitExpenses: [],
  settlements: [],
  currentTripId: defaultTripId,
  activeTab: 'receipts',
  selectedCardId: '',
  paymentFilter: 'ALL',
  subFilter: null,
  periodStart: null,
  periodEnd: null,
  editingReceiptId: null,
  newReceiptDraft: null,
  highlightReceiptId: null,
  markRecent: (highlightReceiptId) => set({ highlightReceiptId }),
  reviewMode: false,
  accountOpen: false,
  reviewReturnTab: null,
  hydrated: false,
  demoMode: false,

  hydrate: (persisted) => {
    if (persisted) {
      const cleaned = (persisted.receipts ?? []).filter((r) => !demoReceiptIds.has(r.id));
      const looksLikeOldDemo = cleaned.length === 0 && (persisted.currentTripId === demoTripId || persisted.trips?.some((t) => t.id === demoTripId));
      if (looksLikeOldDemo) {
        set({ ...defaultState(), newReceiptDraft: null, editingReceiptId: null, hydrated: true, demoMode: false });
        return;
      }
      const rawTrips = (persisted.trips ?? []).filter((t) => t.id !== demoTripId);
      const rawCards = (persisted.cards ?? []).filter((c) => !demoCardIds.has(c.id));
      const trips = rawTrips.length > 0 ? rawTrips : defaultTrips;
      let cards = rawCards.length > 0 ? rawCards : defaultCards;
      const receipts = cleaned.map((r) => { const n = normalizeReceiptCards(r, cards); cards = n.cards; return n.receipt; });
      const currentTripId = trips.some((t) => t.id === persisted.currentTripId)
        ? persisted.currentTripId
        : trips[0]?.id ?? defaultTripId;
      const selectedCardId = cards.some((c) => c.id === persisted.selectedCardId)
        ? persisted.selectedCardId
        : cards[0]?.id ?? '';
      set({
        trips, cards, receipts,
        companions: persisted.companions ?? [],
        splitExpenses: persisted.splitExpenses ?? [],
        settlements: persisted.settlements ?? [],
        currentTripId, selectedCardId, newReceiptDraft: null, editingReceiptId: null, hydrated: true, demoMode: false,
      });
    } else {
      set({ ...defaultState(), hydrated: true, demoMode: false });
    }
  },

  replaceAll: (persisted) => {
    let cards = persisted.cards?.length ? persisted.cards : defaultCards;
    const receipts = (persisted.receipts ?? []).map((r) => { const n = normalizeReceiptCards(r, cards); cards = n.cards; return n.receipt; });
    set({
      trips: persisted.trips?.length ? persisted.trips : defaultTrips,
      cards,
      receipts,
      companions: persisted.companions ?? [],
      splitExpenses: persisted.splitExpenses ?? [],
      settlements: persisted.settlements ?? [],
      currentTripId: persisted.currentTripId || (persisted.trips?.[0]?.id ?? defaultTripId),
      selectedCardId: persisted.selectedCardId || (cards[0]?.id ?? ''),
      newReceiptDraft: null,
      editingReceiptId: null,
      demoMode: false,
      hydrated: true,
    });
  },

  setActiveTab: (activeTab) => set({ activeTab }),
  openEditor: (editingReceiptId) => set({ editingReceiptId, newReceiptDraft: null }),
  startNewReceipt: (cardId) => {
    const id = newReceiptId();
    const card = cardId ? get().cards.find((c) => c.id === cardId) : undefined;
    // 在卡片分類下新增：帶入該分組，但不代填末四碼（非空發票/收據就當成卡號）。
    const payments: ReceiptItem['payments'] = card
      ? [{ type: 'CREDIT_CARD', cardId: card.id, printedLast4: null, providerName: card.brand || null, amountJpy: 0 }]
      : [];
    const draft: ReceiptItem = {
      id,
      tripId: get().currentTripId,
      imageId: null,
      source: 'MANUAL',
      status: 'PARSED',
      txType: 'PURCHASE',
      date: null,
      time: null,
      merchantRaw: '',
      merchantZh: '',
      summaryZh: '',
      totalJpy: null,
      dccTwd: null,
      payments,
      confidence: 'HIGH',
      ocrConfirmed: true,
      manuallyEdited: false,
      reviewed: false,
    };
    set({ newReceiptDraft: draft, editingReceiptId: id });
    return id;
  },
  saveNewReceipt: (patch) => set((s) => {
    if (!s.newReceiptDraft) return {};
    const item = { ...s.newReceiptDraft, ...patch, manuallyEdited: true };
    const norm = normalizeReceiptCards(item, s.cards);
    const base = s.demoMode ? s.receipts.filter((r) => !demoReceiptIds.has(r.id)) : s.receipts;
    return {
      receipts: [...base, norm.receipt],
      cards: norm.cards,
      demoMode: false,
      highlightReceiptId: norm.receipt.id,
      editingReceiptId: null,
      newReceiptDraft: null,
    };
  }),
  closeEditor: () => set({ editingReceiptId: null, newReceiptDraft: null }),
  setCurrentTrip: (currentTripId) => set({ currentTripId, periodStart: null, periodEnd: null }),
  setSelectedCard: (selectedCardId) => set({ selectedCardId }),
  setPaymentFilter: (paymentFilter) => set({ paymentFilter, subFilter: null }),
  setSubFilter: (subFilter) => set({ subFilter }),
  setPeriod: (periodStart, periodEnd) => set({ periodStart, periodEnd, subFilter: null }),
  setReviewMode: (on) => set((s) => on
    ? { reviewMode: true, reviewReturnTab: s.activeTab }
    : { reviewMode: false, activeTab: s.reviewReturnTab ?? s.activeTab, reviewReturnTab: null }),
  setAccountOpen: (accountOpen) => set({ accountOpen }),

  addTrip: (trip) => set((s) => ({ trips: [...s.trips, trip], currentTripId: trip.id })),
  addCard: (card) => set((s) => ({ cards: [...s.cards, card], selectedCardId: card.id })),
  updateCard: (id, patch) => set((s) => ({
    cards: s.cards.map((c) => c.id === id ? { ...c, ...patch } : c),
  })),
  deleteCard: (id) => set((s) => ({
    cards: s.cards.filter((c) => c.id !== id),
    receipts: s.receipts.map((r) => ({
      ...r,
      payments: r.payments.map((p) => p.cardId === id ? { ...p, cardId: null } : p),
    })),
    selectedCardId: s.selectedCardId === id ? '' : s.selectedCardId,
    subFilter: s.subFilter === id ? null : s.subFilter,
  })),
  saveCard: (brand, last4, nickname) => {
    const b = normalizeBrand(brand) || '其他';
    const l = cleanLast4(last4);
    const name = nickname.trim() || defaultCardName(b, l);
    let id = '';
    set((s) => {
      const found = findCardByIdentity(s.cards, b, l);
      if (found) {
        id = found.id;
        return { cards: s.cards.map((c) => c.id === found.id ? { ...c, brand: b, last4: l, nickname: name } : c) };
      }
      id = `card-${Date.now().toString(36)}-${(l ?? 'x').slice(-4)}`;
      const next: Card = { id, brand: b, last4: l, nickname: name, feeRate: 0.015, statementTwd: {}, statementCycle: {} };
      return { cards: [...s.cards, next] };
    });
    return id;
  },
  updateTrip: (id, patch) => set((s) => ({
    trips: s.trips.map((t) => (t.id === id ? { ...t, ...patch } : t)),
  })),
  deleteTrip: (id) => set((s) => {
    const trips = s.trips.filter((t) => t.id !== id);
    return {
      trips,
      receipts: s.receipts.filter((r) => r.tripId !== id),
      companions: s.companions.filter((c) => c.tripId !== id),
      splitExpenses: s.splitExpenses.filter((e) => e.tripId !== id),
      settlements: s.settlements.filter((r) => r.tripId !== id),
      currentTripId: trips[0]?.id ?? '',
    };
  }),

  setStatementTwd: (cardId, tripId, value) =>
    set((s) => ({
      cards: s.cards.map((c) =>
        c.id === cardId
          ? { ...c, statementTwd: { ...c.statementTwd, [tripId]: value } }
          : c,
      ),
    })),
  setStatementCycle: (cardId, tripId, start, end) =>
    set((s) => ({
      cards: s.cards.map((c) =>
        c.id === cardId
          ? { ...c, statementCycle: { ...c.statementCycle, [tripId]: { start, end } } }
          : c,
      ),
    })),
  setRate: (tripId, rate) =>
    set((s) => ({
      trips: s.trips.map((t) => (t.id === tripId ? { ...t, jpyToTwd: rate } : t)),
    })),
  updateReceipt: (id, patch) =>
    set((s) => {
      let cards = s.cards;
      const receipts = s.receipts.map((item) => {
        if (item.id !== id) return item;
        const merged = { ...item, ...patch, manuallyEdited: true };
        const norm = normalizeReceiptCards(merged, cards);
        cards = norm.cards;
        return norm.receipt;
      });
      return { receipts, cards };
    }),
  pendingAmountSync: null,
  requestReceiptUpdate: (id, patch) => {
    const s = get();
    const old = s.receipts.find((r) => r.id === id);
    const linked = s.splitExpenses.find((e) => e.sourceReceiptId === id);
    if (old && linked && ('totalJpy' in patch || 'dccTwd' in patch)) {
      const cur = linked.currency;
      const oldAmount = cur === 'JPY' ? old.totalJpy : old.dccTwd;
      const newAmount = (cur === 'JPY' ? patch.totalJpy : patch.dccTwd) ?? oldAmount;
      if (typeof newAmount === 'number' && newAmount !== oldAmount && newAmount !== linked.amount) {
        set({
          pendingAmountSync: {
            receiptId: id,
            splitId: linked.id,
            currency: cur,
            receiptAmount: newAmount,
            splitAmount: linked.amount,
            patch,
          },
        });
        return;
      }
    }
    s.updateReceipt(id, patch);
  },
  resolveReceiptAmountSync: (updateSplit) => {
    const p = get().pendingAmountSync;
    if (!p) return;
    get().updateReceipt(p.receiptId, p.patch);
    if (updateSplit) get().updateSplitExpense(p.splitId, { amount: p.receiptAmount });
    set({ pendingAmountSync: null });
  },
  dismissReceiptAmountSync: () => set({ pendingAmountSync: null }),
  pendingReceiptDelete: null,
  requestDeleteReceipt: (id) => {
    const s = get();
    const linked = s.splitExpenses.filter((e) => e.sourceReceiptId === id);
    if (linked.length > 0) {
      const receipt = s.receipts.find((r) => r.id === id);
      set({
        pendingReceiptDelete: {
          receiptId: id,
          splitIds: linked.map((e) => e.id),
          title: receipt?.merchantZh || receipt?.merchantRaw || '未辨識',
        },
      });
      return;
    }
    s.deleteReceipt(id);
  },
  resolveReceiptDelete: (deleteSplits) => {
    const p = get().pendingReceiptDelete;
    if (!p) return;
    get().deleteReceipt(p.receiptId);
    if (deleteSplits) p.splitIds.forEach((sid) => get().deleteSplitExpense(sid));
    set({ pendingReceiptDelete: null });
  },
  dismissReceiptDelete: () => set({ pendingReceiptDelete: null }),
  addReceipt: (item) => set((s) => {
    const base = s.demoMode ? s.receipts.filter((r) => !demoReceiptIds.has(r.id)) : s.receipts;
    const norm = normalizeReceiptCards(item, s.cards);
    return { receipts: [...base, norm.receipt], cards: norm.cards, demoMode: false };
  }),
  addReceipts: (items) => set((s) => {
    const base = s.demoMode ? s.receipts.filter((r) => !demoReceiptIds.has(r.id)) : s.receipts;
    let cards = s.cards;
    const normalized = items.map((it) => { const r = normalizeReceiptCards(it, cards); cards = r.cards; return r.receipt; });
    return { receipts: [...base, ...normalized], cards, demoMode: false };
  }),
  setReceiptStatus: (id, status) => set((s) => ({
    receipts: s.receipts.map((item) => item.id === id ? { ...item, status } : item),
  })),
  replaceReceipt: (id, next) => set((s) => {
    const norm = normalizeReceiptCards(next, s.cards);
    return { receipts: s.receipts.map((item) => item.id === id ? norm.receipt : item), cards: norm.cards };
  }),
  deleteReceipt: (id) => set((s) => {
    const target = s.receipts.find((item) => item.id === id);
    if (target?.imageId) void deleteImage(target.imageId);
    return { receipts: s.receipts.filter((item) => item.id !== id) };
  }),
  clearDemoData: () => set((s) => {
    for (const item of s.receipts) {
      if (demoReceiptIds.has(item.id) && item.imageId) void deleteImage(item.imageId);
    }
    const receipts = s.receipts.filter((item) => !demoReceiptIds.has(item.id));
    const trips = s.trips.some((t) => t.id === demoTripId) ? defaultTrips : s.trips;
    const cards = s.cards.some((c) => demoCardIds.has(c.id)) ? defaultCards : s.cards;
    const currentTripId = trips.some((t) => t.id === s.currentTripId) ? s.currentTripId : (trips[0]?.id ?? defaultTripId);
    const selectedCardId = cards.some((c) => c.id === s.selectedCardId) ? s.selectedCardId : (cards[0]?.id ?? '');
    return { receipts, trips, cards, currentTripId, selectedCardId, demoMode: false };
  }),
  reviewReceipt: (id) =>
    set((s) => ({
      receipts: s.receipts.map((item) =>
        item.id === id ? { ...item, reviewed: true } : item,
      ),
    })),

  addCompanion: (tripId, name) => set((s) => ({
    companions: [...s.companions, {
      id: `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      tripId,
      name: name.trim(),
      createdAt: new Date().toISOString(),
    }],
  })),
  setCompanionArchived: (id, archived) => set((s) => ({
    companions: s.companions.map((c) => c.id === id ? { ...c, archived } : c),
  })),
  deleteCompanion: (id) => set((s) => ({ companions: s.companions.filter((c) => c.id !== id) })),
  addSplitExpense: (expense) => set((s) => ({ splitExpenses: [...s.splitExpenses, expense] })),
  updateSplitExpense: (id, patch) => set((s) => ({
    splitExpenses: s.splitExpenses.map((e) => e.id === id ? { ...e, ...patch } : e),
  })),
  deleteSplitExpense: (id) => set((s) => ({
    splitExpenses: s.splitExpenses.filter((e) => e.id !== id),
  })),
  addSettlement: (settlement) => set((s) => ({ settlements: [...s.settlements, settlement] })),
  deleteSettlement: (id) => set((s) => ({ settlements: s.settlements.filter((r) => r.id !== id) })),
  copyReceiptsToSplits: (tripId) => {
    const s = get();
    const participants = [
      ME,
      ...s.companions.filter((c) => c.tripId === tripId && !c.archived).map((c) => c.id),
    ];
    const copied = new Set(
      s.splitExpenses.filter((e) => e.sourceReceiptId).map((e) => e.sourceReceiptId),
    );
    const now = new Date().toISOString();
    const additions: SplitExpense[] = [];
    for (const r of s.receipts) {
      if (r.tripId !== tripId || r.status === 'PENDING' || r.txType === 'REFUND') continue;
      if (r.id && copied.has(r.id)) continue;
      const currency: SplitCurrency = r.dccTwd !== null ? 'TWD' : 'JPY';
      const amount = currency === 'TWD' ? r.dccTwd : r.totalJpy;
      if (amount === null || !Number.isSafeInteger(amount) || amount <= 0) continue;
      additions.push({
        id: `split-${r.id}`,
        tripId,
        title: r.merchantZh || r.merchantRaw || '未命名',
        currency,
        amount,
        paidBy: ME,
        splitMode: 'EQUAL',
        participants: [...participants],
        date: r.date,
        sourceReceiptId: r.id,
        createdAt: now,
      });
    }
    if (additions.length > 0) set({ splitExpenses: [...s.splitExpenses, ...additions] });
    return additions.length;
  },
}));
