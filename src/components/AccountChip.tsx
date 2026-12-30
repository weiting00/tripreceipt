import { UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useReceiptStore } from '@/store/useReceiptStore';

/** 右上角帳號入口：點擊開啟帳號頁面。 */
export function AccountChip() {
  const setAccountOpen = useReceiptStore((s) => s.setAccountOpen);

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="帳號"
      className="ml-auto shrink-0 rounded-full bg-surface text-on-surface hover:bg-surface-container"
      onClick={() => setAccountOpen(true)}
    >
      <UserRound className="h-5 w-5" />
    </Button>
  );
}
