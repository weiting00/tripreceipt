import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { formatSplitAmount } from '@/logic/splitEngine';
import { useReceiptStore } from '@/store/useReceiptStore';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  receiptAmount: string;
  splitAmount: string;
  onOnlyThis: () => void;
  onBoth: () => void;
}

export function AmountSyncDialog({ open, onOpenChange, receiptAmount, splitAmount, onOnlyThis, onBoth }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>金額不同</DialogTitle>
        <div className="mt-3 space-y-1 text-[13px]">
          <p>收據 <span className="font-semibold tabular-nums">{receiptAmount}</span></p>
          <p>分帳 <span className="font-semibold tabular-nums">{splitAmount}</span></p>
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <Button onClick={onOnlyThis}>只改這邊</Button>
          <Button variant="outline" onClick={onBoth}>兩邊一起改</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function AmountSyncGuard() {
  const pending = useReceiptStore((s) => s.pendingAmountSync);
  const resolve = useReceiptStore((s) => s.resolveReceiptAmountSync);
  const dismiss = useReceiptStore((s) => s.dismissReceiptAmountSync);
  return (
    <AmountSyncDialog
      open={pending !== null}
      onOpenChange={(v) => { if (!v) dismiss(); }}
      receiptAmount={pending ? formatSplitAmount(pending.currency, pending.receiptAmount) : ''}
      splitAmount={pending ? formatSplitAmount(pending.currency, pending.splitAmount) : ''}
      onOnlyThis={() => resolve(false)}
      onBoth={() => resolve(true)}
    />
  );
}
