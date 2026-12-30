import { useEffect, useState } from 'react';
import { Cloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { isSyncConfigured, signInWithEmail } from '@/services/syncService';
import { useAuthState } from '@/hooks/useAuthState';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { authed } = useAuthState();

  useEffect(() => {
    if (authed) setError('');
  }, [authed]);

  if (!isSyncConfigured()) return null;

  return (
    <div className="mx-auto flex min-h-screen max-w-md items-center bg-surface-container-low px-5 py-8">
      <Card className="w-full p-5">
        <div className="flex items-center gap-2 text-primary">
          <Cloud className="h-5 w-5" />
          <p className="font-label text-label-lg tracking-wide">TripReceipt Align</p>
        </div>
        <h1 className="mt-4 font-headline text-headline-lg text-on-surface">登入</h1>
        <p className="mt-2 font-body text-body-md leading-6 text-on-surface-variant">
          用 Email 登入後，同一個帳號在不同裝置可以看到同一份資料。
        </p>

        <div className="mt-6 space-y-3">
          <label className="block font-label text-label-lg text-on-surface-variant">Email
            <Input
              className="mt-1"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>

          <Button
            className="w-full"
            disabled={busy || !email}
            onClick={async () => {
              setBusy(true); setError('');
              const res = await signInWithEmail(email.trim());
              setBusy(false);
              if (res.error) setError(res.error); else setLinkSent(true);
            }}
          >
            {linkSent ? '重寄登入連結' : '寄登入連結'}
          </Button>

          {linkSent && <p className="font-body text-label-sm leading-5 text-on-surface-variant">已寄出登入連結，請到 Email 點連結完成登入。</p>}
          {error && <p className="rounded-lg bg-error-container px-3 py-2 font-body text-label-sm text-on-error-container">{error}</p>}
        </div>
      </Card>
    </div>
  );
}
