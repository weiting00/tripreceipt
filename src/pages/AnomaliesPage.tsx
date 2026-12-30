import { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { ReceiptCard } from '@/components/ReceiptCard';
import { useReceiptStore } from '@/store/useReceiptStore';
import { computeAnomalies } from '@/logic/calcEngine';
import type { Anomaly, ReceiptItem } from '@/types';

function groupByReceipt(anomalies: Anomaly[], receipts: ReceiptItem[]) {
  const map = new Map<string, Anomaly[]>();
  for (const a of anomalies) {
    const list = map.get(a.receiptId) ?? [];
    list.push(a);
    map.set(a.receiptId, list);
  }
  return [...map.entries()].flatMap(([receiptId, list]) => {
    const item = receipts.find((r) => r.id === receiptId);
    return item ? [{ item, list }] : [];
  });
}

export function AnomaliesPage() {
  const { receipts, currentTripId, cards, openEditor, requestDeleteReceipt, updateReceipt } = useReceiptStore();
  const anomalies = useMemo(
    () => computeAnomalies(receipts, currentTripId),
    [receipts, currentTripId],
  );
  const grouped = useMemo(() => groupByReceipt(anomalies, receipts), [anomalies, receipts]);

  return (
    <div className="space-y-5 px-5 py-5">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
          <AlertTriangle className="h-4 w-4 text-warning" />
          待確認
        </span>
        <span className="ml-auto font-label text-label-sm text-on-surface-variant tabular-nums">{grouped.length} 筆</span>
      </div>

      {grouped.length === 0 && (
        <Card className="p-8 text-center">
          <p className="font-title text-title-md text-success">目前沒有異常</p>
          <p className="mt-1 font-body text-label-sm text-on-surface-variant">所有收據的資料都完整了。</p>
        </Card>
      )}

      {grouped.map(({ item }) => (
        <ReceiptCard
          key={item.id}
          item={item}
          allItems={receipts}
          cards={cards}
          mode="reconcile"
          onUpdate={updateReceipt}
          onDelete={requestDeleteReceipt}
          onEdit={openEditor}
        />
      ))}
    </div>
  );
}
