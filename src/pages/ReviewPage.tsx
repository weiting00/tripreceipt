import { Check, ChevronLeft, ChevronRight, Pencil, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useReceiptStore } from '@/store/useReceiptStore';
import { filterByPeriod, formatTwd, matchesPaymentFilter, receiptDisplayAmount, sortByDateTime } from '@/logic/calcEngine';
import { useImageUrl } from '@/hooks/useImageUrl';

export function ReviewPage() {
  const {
    receipts, currentTripId, cards, paymentFilter, subFilter, setReviewMode,
    reviewReceipt, requestDeleteReceipt, openEditor, periodStart, periodEnd,
  } = useReceiptStore();
  const [index, setIndex] = useState(0);

  const list = useMemo(() => sortByDateTime(filterByPeriod(
    receipts.filter((r) => r.tripId === currentTripId && matchesPaymentFilter(r, paymentFilter, subFilter)),
    periodStart,
    periodEnd,
  )), [receipts, currentTripId, paymentFilter, subFilter, periodStart, periodEnd]);
  const item = list[index];
  const reviewedCount = list.filter((r) => r.reviewed).length;
  const paymentLabels = {
    CREDIT_CARD: '信用卡', IC_CARD: '交通卡', E_PAY: '電子支付', CASH: '現金', UNKNOWN: '未知', ALL: '全部',
  } as const;
  const filterLabel = paymentFilter === 'ALL'
    ? '全部'
    : paymentFilter === 'CREDIT_CARD'
      ? (subFilter === 'none' ? '未分類' : subFilter ? cards.find((c) => c.id === subFilter)?.nickname ?? '未命名卡片' : paymentLabels.CREDIT_CARD)
      : subFilter ?? paymentLabels[paymentFilter];
  const imageUrl = useImageUrl(item?.imageId);

  if (!item || index >= list.length) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-surface-container-low px-6 text-center">
        <Check className="h-10 w-10 text-success" />
        <p className="mt-3 font-title text-title-lg text-on-surface">{!item ? '這個分類沒有收據可核對' : '都比對完了'}</p>
        <p className="mt-1 font-body text-label-sm text-on-surface-variant tabular-nums">已確認 {reviewedCount} / {list.length} 筆</p>
        <Button className="mt-4" onClick={() => setReviewMode(false)}>回到對帳</Button>
      </div>
    );
  }

  const next = () => {
    reviewReceipt(item.id);
    setIndex((i) => i + 1);
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface-container-low">
      <div className="flex items-center gap-2 bg-surface-container-lowest px-5 py-3">
        <Button variant="ghost" size="icon" onClick={() => setReviewMode(false)} aria-label="離開核對">
          <X className="h-5 w-5" />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="font-title text-title-md text-on-surface">逐筆核對</p>
          <p className="font-label text-label-sm text-on-surface-variant tabular-nums">{filterLabel} · 已確認 {reviewedCount} / {list.length}</p>
        </div>
        <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{index + 1} / {list.length}</span>
      </div>

      <div className="flex-1 px-5 py-5">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-title text-title-lg text-on-surface">{item.merchantZh || item.merchantRaw || '未辨識'}</p>
              <p className="mt-1 font-mono text-label-sm text-on-surface-variant tabular-nums">{item.date ?? '----'} {item.time ?? ''}</p>
            </div>
            <span className="shrink-0 font-mono text-mono-lg text-on-surface tabular-nums">
              {receiptDisplayAmount(item)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-1">
            {item.dccTwd !== null && <Badge variant="neutral">台幣結帳 {formatTwd(item.dccTwd)}・已計入估算</Badge>}
            {item.confidence === 'LOW' && <Badge variant="warn">低信心</Badge>}
            {item.reviewed && <Badge variant="success">已確認</Badge>}
          </div>

          <div className="mt-4 overflow-hidden rounded-lg bg-surface-container-low">
            {imageUrl ? (
              <img src={imageUrl} alt="收據照片" className="max-h-[50vh] w-full object-contain" />
            ) : (
              <div className="flex h-40 items-center justify-center text-on-surface-variant">
                <span className="font-body text-label-sm">{item.imageId ? '照片載入中…' : '這筆沒有照片'}</span>
              </div>
            )}
          </div>
        </Card>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
            <ChevronLeft className="h-4 w-4" />上一筆
          </Button>
          <Button variant="outline" onClick={next}>
            確認這筆<ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-2 flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => openEditor(item.id)}>
            <Pencil className="h-4 w-4" />有問題・去編輯
          </Button>
          <Button variant="ghost" className="text-danger" onClick={() => { requestDeleteReceipt(item.id); setIndex((i) => Math.min(i, list.length - 2)); }}>
            <Trash2 className="h-4 w-4" />刪除
          </Button>
        </div>
      </div>
    </div>
  );
}
