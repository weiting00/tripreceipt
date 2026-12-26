export interface Trip {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  jpyToTwd: number | null;
}

export interface Card {
  id: string;
  brand: string; // 收據上的卡別（Mastercard / VISA / JCB / AMEX / 其他）
  last4: string | null; // 收據上明確印出的卡號末四碼
  nickname: string; // 使用者取的名字；沒取時 = 卡別 + 卡號
  feeRate: number; // e.g. 0.015 for 1.5%
  statementTwd: Record<string, number>; // key = tripId，台灣信用卡帳單台幣金額（不含手續費）
  statementCycle: Record<string, { start: string; end: string }>; // key = tripId，帳單週期
}

export type PaymentType = 'CREDIT_CARD' | 'IC_CARD' | 'E_PAY' | 'CASH' | 'UNKNOWN';

export interface Payment {
  type: PaymentType;
  cardId: string | null;
  printedLast4: string | null;
  /** 交通卡 / 電子支付的發行或服務名稱，例如 Suica、LINE Pay。 */
  providerName?: string | null;
  amountJpy: number;
}

export type ReceiptStatus = 'PENDING' | 'PARSED' | 'FAILED';
export type TxType = 'PURCHASE' | 'TOPUP' | 'REFUND';
export type Confidence = 'HIGH' | 'LOW';
export type ReceiptSource = 'OCR' | 'MANUAL';

export interface ReceiptItem {
  id: string;
  tripId: string;
  imageId: string | null; // 手動新增時為 null
  source: ReceiptSource;
  status: ReceiptStatus;
  txType: TxType;
  date: string | null; // YYYY-MM-DD
  time: string | null; // HH:mm
  merchantRaw: string;
  merchantZh: string;
  summaryZh: string;
  totalJpy: number | null;
  dccTwd: number | null;
  payments: Payment[];
  confidence: Confidence;
  ocrConfirmed: boolean; // 辨識內容已確認
  manuallyEdited: boolean; // 手改過的欄位，重新辨識時不得覆蓋
  reviewed: boolean; // 逐筆核對時按過「確認這筆」
  /** 誰付的；舊資料與收據頁拍的留空，視為我付、進個人對帳。其餘為 Companion.id。 */
  paidBy?: SplitPartyId;
  /** 使用者選擇忽略的異常種類；舊資料沒有這個欄位時視為空陣列。 */
  ignoredAnomalies?: AnomalyKind[];
}

// AI provider output (before being merged into a ReceiptItem)
export interface ReceiptDraft {
  txType: TxType;
  date: string | null;
  time: string | null;
  merchantRaw: string;
  merchantZh: string;
  summaryZh: string;
  totalJpy: number | null;
  dccTwd: number | null;
  payments: Payment[];
  confidence: Confidence;
}

export type AnomalyKind =
  | 'LOW_CONFIDENCE'
  | 'MISSING_CARD'
  | 'MISSING_LAST4'
  | 'DCC'
  | 'DUPLICATE'
  | 'FAILED';

export interface Anomaly {
  kind: AnomalyKind;
  receiptId: string;
  label: string;
  detail: string;
}

// ── 分帳（獨立於收據／對帳，幣別分開結算）──
export type SplitCurrency = 'JPY' | 'TWD';
export type SplitMode = 'EQUAL' | 'EXACT' | 'PERCENT' | 'SHARES';
/** 'me' 代表使用者自己；其餘為 Companion.id。 */
export type SplitPartyId = string;

export interface Companion {
  id: string;
  tripId: string;
  name: string;
  archived?: boolean;
  createdAt: string;
}

export interface SplitExpense {
  id: string;
  tripId: string;
  title: string;
  currency: SplitCurrency;
  /** 非負整數：JPY 圓 / TWD 元 */
  amount: number;
  paidBy: SplitPartyId;
  splitMode: SplitMode;
  participants: SplitPartyId[];
  /** EXACT=整數最小單位、PERCENT=basis points(10000=100%)、SHARES=整數份；EQUAL 不用 */
  weights?: Record<string, number>;
  date: string | null;
  sourceReceiptId?: string | null;
  createdAt: string;
}

export interface SettlementRecord {
  id: string;
  tripId: string;
  currency: SplitCurrency;
  fromId: SplitPartyId;
  toId: SplitPartyId;
  amount: number;
  date: string;
  createdAt: string;
}
