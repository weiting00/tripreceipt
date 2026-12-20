import { Cloud, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthState } from '@/hooks/useAuthState';
import { signOut } from '@/services/syncService';
import { useReceiptStore } from '@/store/useReceiptStore';

/** ID（Email）放最上列右邊；一個 ID 下面才有多個旅程。 */
export function AccountChip() {
  const { configured, authed, email } = useAuthState();
  const setActiveTab = useReceiptStore((s) => s.setActiveTab);

  if (!configured) {
    return <span className="ml-auto shrink-0 text-[10px] text-slate-400">本機模式</span>;
  }
  if (!authed) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="ml-auto h-7 gap-1 px-2 text-[10px] text-slate-500"
        onClick={() => setActiveTab('receipts')}
      >
        <LogIn className="h-3 w-3" />登入 ID
      </Button>
    );
  }
  return (
    <div className="ml-auto flex min-w-0 items-center gap-1.5 text-[10px] text-green-700">
      <Cloud className="h-3 w-3 shrink-0" />
      <span className="max-w-[42vw] truncate tabular-nums">{email ?? '已同步'}</span>
      <Button
        variant="ghost"
        size="sm"
        className="h-6 shrink-0 px-1 text-[10px] text-green-700 underline"
        onClick={() => { void signOut(); }}
      >
        登出
      </Button>
    </div>
  );
}
