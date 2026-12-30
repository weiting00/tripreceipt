import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { receiptDisplayAmount } from '@/logic/calcEngine';
import { useReceiptStore } from '@/store/useReceiptStore';
import type { ReceiptItem } from '@/types';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSelect: (receipt: ReceiptItem) => void;
}

export function ImportReceiptDialog({ open, onOpenChange, onSelect }: Props) {
  const currentTripId = useReceiptStore((s) => s.currentTripId);
  const receipts = useReceiptStore((s) => s.receipts);
  const splitExpenses = useReceiptStore((s) => s.splitExpenses);

  const candidates = useMemo(() => {
    const linked = new Set(
      splitExpenses
        .filter((e) => e.tripId === currentTripId && e.sourceReceiptId)
        .map((e) => e.sourceReceiptId as string),
    );
    return receipts
      .filter((r) => r.tripId === currentTripId
        && r.status === 'PARSED'
        && r.txType !== 'REFUND'
        && r.merchantZh !== '辨識中…'
        && (r.totalJpy !== null || r.dccTwd !== null)
        && !linked.has(r.id))
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || b.id.localeCompare(a.id));
  }, [receipts, splitExpenses, currentTripId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>導入收據</DialogTitle>
        <div className="mt-4 max-h-[60vh] space-y-2 overflow-y-auto">
          {candidates.length === 0 && <p className="font-body text-label-sm text-on-surface-variant">沒有可導入的收據</p>}
          {candidates.map((r) => (
            <Card key={r.id} className="flex items-center gap-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium">{r.merchantZh || r.merchantRaw || '未辨識'}</p>
                {r.date && <p className="font-body text-label-sm text-on-surface-variant tabular-nums">{r.date}</p>}
              </div>
              <span className="shrink-0 text-[14px] font-semibold tabular-nums text-primary">
                {receiptDisplayAmount(r)}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { onOpenChange(false); onSelect(r); }}
                aria-label={`導入 ${r.merchantZh || r.merchantRaw || '未辨識'}`}
              >
                導入
              </Button>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
