import type { Anomaly, Card, PaymentType, ReceiptItem, Trip } from '@/types';

/** 卡片總額 = 未排除、付款方式有 cardId 的金額加總，REFUND 為負。 */
export function cardTotalJpy(items: ReceiptItem[], cardId: string, tripId: string): number {
  return items.reduce((sum, item) => {
    if (item.tripId !== tripId) return sum;
    if (hasDcc(item)) return sum; // DCC 直接以台幣計，不換算
    const pay = item.payments.find(
      (p) => p.cardId === cardId && p.type === 'CREDIT_CARD',
    );
    if (!pay) return sum;
    const amount = Math.abs(pay.amountJpy || item.totalJpy || 0);
    return sum + (item.txType === 'REFUND' ? -amount : amount);
  }, 0);
}

/** 卡片所有日圓加總（跨所有卡片，同規則）。 */
export function appTotalJpy(items: ReceiptItem[], tripId: string): number {
  return items.reduce((sum, item) => {
    if (item.tripId !== tripId) return sum;
    const hasCard = item.payments.some(
      (p) => p.type === 'CREDIT_CARD' && p.cardId !== null,
    );
    if (!hasCard) return sum;
    const amount = Math.abs(item.totalJpy ?? 0);
    return sum + (item.txType === 'REFUND' ? -amount : amount);
  }, 0);
}

/** 差額 = 帳單台幣 − App 台幣估算 */
export function differenceTwd(statementTwd: number, appTwd: number): number {
  return statementTwd - appTwd;
}

/** 日圓換台幣 = 日圓 × 匯率 ×（1 + 該卡手續費率）。匯率未輸入回傳 null。 */
export function estimateTwd(
  jpy: number,
  trip: Trip | undefined,
  card: Card | undefined,
): number | null {
  if (!trip?.jpyToTwd) return null;
  const fee = card?.feeRate ?? 0;
  return Math.round(jpy * trip.jpyToTwd * (1 + fee));
}

/** 卡片 DCC 台幣交易加總（直接以台幣計，不換算）。 */
export function cardDccTwd(items: ReceiptItem[], cardId: string, tripId: string): number {
  return items.reduce((sum, item) => {
    if (item.tripId !== tripId || item.dccTwd === null) return sum;
    const pay = item.payments.find((p) => p.cardId === cardId && p.type === 'CREDIT_CARD');
    if (!pay) return sum;
    const amount = Math.abs(item.dccTwd);
    return sum + (item.txType === 'REFUND' ? -amount : amount);
  }, 0);
}

/** App 台幣估算 = 日圓換算（含手續費）+ DCC 台幣。匯率未輸入時 DCC 仍可計。 */
export function appEstimateTwd(
  items: ReceiptItem[],
  cardId: string,
  trip: Trip | undefined,
  card: Card | undefined,
): number | null {
  if (!trip) return null;
  const jpy = cardTotalJpy(items, cardId, trip.id);
  const dcc = cardDccTwd(items, cardId, trip.id);
  const converted = estimateTwd(jpy, trip, card);
  if (converted === null) return dcc > 0 ? dcc : null;
  return converted + dcc;
}

export function hasDcc(item: ReceiptItem): boolean {
  return item.dccTwd !== null && item.dccTwd !== undefined;
}

/** 對帳頁與逐筆比對共用：依照目前付款方式與分類決定明細是否可見。 */
export function matchesPaymentFilter(
  item: ReceiptItem,
  paymentFilter: PaymentType | 'ALL',
  subFilter: string | null,
): boolean {
  if (paymentFilter === 'ALL') return true;
  if (!item.payments.some((p) => p.type === paymentFilter)) return false;
  if (!subFilter) return true;
  if (paymentFilter === 'CREDIT_CARD') {
    return item.payments.some((p) => p.type === 'CREDIT_CARD'
      && (subFilter === 'none' ? !p.cardId : p.cardId === subFilter));
  }
  return item.payments.some((p) => p.type === paymentFilter && p.providerName === subFilter);
}

/** 只留日期落在 start..end（含）內的明細；只填一邊也生效；日期未知者保留。 */
export function filterByPeriod(items: ReceiptItem[], start: string | null, end: string | null): ReceiptItem[] {
  if (!start && !end) return items;
  return items.filter((item) => {
    if (!item.date) return true;
    if (start && item.date < start) return false;
    if (end && item.date > end) return false;
    return true;
  });
}

/** 疑似重複：同日期、同金額、同正規化店名；兩筆都有時間且相差 > 5 分鐘則不標。 */
export function isDuplicate(a: ReceiptItem, b: ReceiptItem): boolean {
  if (a.id === b.id) return false;
  if (a.date !== b.date) return false;
  if (a.totalJpy === null || b.totalJpy === null) return false;
  if (a.totalJpy !== b.totalJpy) return false;
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '');
  if (norm(a.merchantRaw) !== norm(b.merchantRaw)) return false;
  if (a.time && b.time) {
    const toMin = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };
    if (Math.abs(toMin(a.time) - toMin(b.time)) > 5) return false;
  }
  return true;
}

/** 缺卡別：付款方式為 UNKNOWN，或信用卡但 cardId 為 null。 */
export function isMissingCard(item: ReceiptItem): boolean {
  return item.payments.some(
    (p) => p.type === 'UNKNOWN' || (p.type === 'CREDIT_CARD' && p.cardId === null && p.printedLast4 !== null),
  );
}

/** 信用卡沒有明確末四碼且尚未歸組：無法確認是哪張卡。已手動歸到卡片名稱的，不視為異常。 */
export function isMissingLast4(item: ReceiptItem): boolean {
  return item.payments.some(
    (p) => p.type === 'CREDIT_CARD' && p.printedLast4 === null && !p.cardId,
  );
}

/** 異常標記由程式即時計算，不存進資料。 */
export function computeAnomalies(
  items: ReceiptItem[],
  tripId: string,
  _includeIgnored = false,
): Anomaly[] {
  // 等待 AI 辨識中的過渡狀態不算異常，否則異常數字會一直跳。
  const scoped = items.filter((i) => i.tripId === tripId && i.status !== 'PENDING');
  const result: Anomaly[] = [];

  for (const item of scoped) {
    if (item.status === 'FAILED') {
      result.push({
        kind: 'FAILED',
        receiptId: item.id,
        label: '解析失敗',
        detail: item.merchantRaw || '照片無法辨識，請重試或手動新增',
      });
      continue;
    }
    if (item.confidence === 'LOW' && !item.ocrConfirmed) {
      result.push({
        kind: 'LOW_CONFIDENCE',
        receiptId: item.id,
        label: '低信心辨識',
        detail: `${item.merchantZh || item.merchantRaw || '未辨識'}・請確認金額與日期`,
      });
    }
    if (isMissingCard(item)) {
      result.push({
        kind: 'MISSING_CARD',
        receiptId: item.id,
        label: '缺卡別',
        detail: `${item.merchantZh || item.merchantRaw || '未辨識'}・請指定付款卡片`,
      });
    }
    if (isMissingLast4(item)) {
      result.push({
        kind: 'MISSING_LAST4',
        receiptId: item.id,
        label: '沒看到卡號末四碼',
        detail: `${item.merchantZh || item.merchantRaw || '未辨識'}・補卡號或選擇忽略`,
      });
    }
    // DCC 台幣已計入估算，不是異常，不列入異常頁。
  }

  for (let i = 0; i < scoped.length; i++) {
    for (let j = i + 1; j < scoped.length; j++) {
      if (isDuplicate(scoped[i], scoped[j])) {
        for (const item of [scoped[i], scoped[j]]) {
          if (result.some((a) => a.receiptId === item.id && a.kind === 'DUPLICATE')) continue;
          result.push({
            kind: 'DUPLICATE',
            receiptId: item.id,
            label: '疑似重複',
            detail: `${item.merchantZh || item.merchantRaw}・同日同額，請檢查是否重複上傳`,
          });
        }
      }
    }
  }

  return result;
}

/** 排序：消費日期與時間由新到舊；沒有日期的收據一律放最後。 */
export function sortByDateTime(items: ReceiptItem[]): ReceiptItem[] {
  return [...items].sort((a, b) => {
    if (!a.date && !b.date) return 0;
    if (!a.date) return 1;
    if (!b.date) return -1;
    const da = `${a.date} ${a.time ?? ''}`;
    const db = `${b.date} ${b.time ?? ''}`;
    return db.localeCompare(da);
  });
}

export function formatJpy(n: number): string {
  return `¥${Math.round(n).toLocaleString('ja-JP')}`;
}

export function formatTwd(n: number): string {
  return `NT$${Math.round(n).toLocaleString('zh-TW')}`;
}

/** 列表/核對頁的單筆金額：台幣結帳用 NT$，其餘用 ¥；退款帶負號。 */
export function receiptDisplayAmount(item: ReceiptItem): string {
  const sign = item.txType === 'REFUND' ? -1 : 1;
  if (hasDcc(item)) return formatTwd((item.dccTwd ?? 0) * sign);
  if (item.totalJpy === null) return '—';
  return formatJpy(item.totalJpy * sign);
}
