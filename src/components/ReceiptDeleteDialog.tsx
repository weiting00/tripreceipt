import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useReceiptStore } from '@/store/useReceiptStore';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  splitCount: number;
  onOnlyReceipt: () => void;
  onWithSplits: () => void;
}

export function ReceiptDeleteDialog({ open, onOpenChange, title, splitCount, onOnlyReceipt, onWithSplits }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>刪除收據</DialogTitle>
        <p className="mt-3 text-[13px]">{title} 已連結 {splitCount} 筆分帳</p>
        <div className="mt-4 flex flex-col gap-2">
          <Button variant="outline" onClick={onOnlyReceipt}>只刪收據</Button>
          <Button variant="destructive" onClick={onWithSplits}>連分帳一起刪</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ReceiptDeleteGuard() {
  const pending = useReceiptStore((s) => s.pendingReceiptDelete);
  const resolve = useReceiptStore((s) => s.resolveReceiptDelete);
  const dismiss = useReceiptStore((s) => s.dismissReceiptDelete);
  return (
    <ReceiptDeleteDialog
      open={pending !== null}
      onOpenChange={(v) => { if (!v) dismiss(); }}
      title={pending?.title ?? ''}
      splitCount={pending?.splitIds.length ?? 0}
      onOnlyReceipt={() => resolve(false)}
      onWithSplits={() => resolve(true)}
    />
  );
}
