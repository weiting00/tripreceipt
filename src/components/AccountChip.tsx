import { Cloud, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthState } from '@/hooks/useAuthState';
import { signOut } from '@/services/syncService';
import { useReceiptStore } from '@/store/useReceiptStore';

/** ID（Email）放最上列右邊；一個 ID 下面才有多個旅程。 */
export function AccountChip() {
  const { configured, authed, email } = useAuthState();
  const setActiveTab = useReceiptStore((s) => s.setActiveTab);
  const avatar = (
    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sensaicha font-title text-title-md text-mushikuriiro" aria-hidden="true">梅</span>
  );

  if (!configured) {
    return (
      <div className="ml-auto flex shrink-0 flex-col items-end gap-1">
        {avatar}
        <span className="font-label text-label-sm text-on-surface-variant">本機模式</span>
      </div>
    );
  }
  if (!authed) {
    return (
      <div className="ml-auto flex shrink-0 flex-col items-end gap-1">
        {avatar}
        <Button
          variant="ghost"
          size="sm"
          className="gap-1 px-2 font-label text-label-sm text-on-surface-variant"
          onClick={() => setActiveTab('receipts')}
        >
          <LogIn className="h-3 w-3" />登入 ID
        </Button>
      </div>
    );
  }
  return (
    <div className="ml-auto flex min-w-0 flex-col items-end gap-1">
      {avatar}
      <div className="flex items-center gap-1 font-label text-label-sm text-success">
        <Cloud className="h-3 w-3 shrink-0" />
        <span className="max-w-[42vw] truncate tabular-nums">{email ?? '已同步'}</span>
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 px-1 font-label text-label-sm text-success underline"
          onClick={() => { void signOut(); }}
        >
          登出
        </Button>
      </div>
    </div>
  );
}
