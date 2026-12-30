import { ChevronLeft, Cloud, LogIn, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuthState } from '@/hooks/useAuthState';
import { signOut } from '@/services/syncService';
import { useReceiptStore } from '@/store/useReceiptStore';

export function AccountPage() {
  const { configured, authed, email } = useAuthState();
  const setAccountOpen = useReceiptStore((s) => s.setAccountOpen);

  return (
    <div className="mx-auto min-h-screen max-w-md bg-surface-container-low shadow-sm">
      <div className="flex items-center gap-2 bg-surface-container-lowest px-4 py-3">
        <Button variant="ghost" size="icon" aria-label="返回" onClick={() => setAccountOpen(false)}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h1 className="font-title text-title-lg text-on-surface">帳號</h1>
      </div>

      <div className="space-y-4 px-5 py-5">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sensaicha font-title text-title-lg text-mushikuriiro" aria-hidden="true">
              梅
            </span>
            <div className="min-w-0">
              <p className="font-title text-title-md text-on-surface">我的帳號</p>
              {!configured && <p className="mt-0.5 font-body text-label-sm text-on-surface-variant">本機模式</p>}
              {configured && authed && (
                <p className="mt-0.5 truncate font-mono text-label-sm text-on-surface-variant tabular-nums">{email ?? '已同步'}</p>
              )}
              {configured && !authed && (
                <p className="mt-0.5 font-body text-label-sm text-on-surface-variant">尚未登入</p>
              )}
            </div>
          </div>
        </Card>

        {!configured && (
          <Card className="p-4">
            <p className="font-title text-title-md text-on-surface">雲端同步</p>
            <p className="mt-1 font-body text-label-sm leading-5 text-on-surface-variant">
              尚未設定雲端同步，資料目前只在這台裝置。
            </p>
          </Card>
        )}

        {configured && authed && (
          <Card className="space-y-3 p-4">
            <div className="flex items-center gap-2 text-success">
              <Cloud className="h-4 w-4" />
              <p className="font-label text-label-lg">雲端同步中</p>
            </div>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => { void signOut().then(() => setAccountOpen(false)); }}
            >
              <LogOut className="h-4 w-4" />登出
            </Button>
          </Card>
        )}

        {configured && !authed && (
          <Card className="space-y-3 p-4">
            <p className="font-body text-label-sm leading-5 text-on-surface-variant">
              登入後，同一個帳號在不同裝置可以看到同一份資料。
            </p>
            <Button className="w-full" onClick={() => setAccountOpen(false)}>
              <LogIn className="h-4 w-4" />前往登入
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
