import { useEffect, useState } from 'react';
import { Cloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { isSyncConfigured, signInWithEmail, verifyOtp } from '@/services/syncService';
import { useAuthState } from '@/hooks/useAuthState';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { authed } = useAuthState();

  useEffect(() => {
    if (authed) setError('');
  }, [authed]);

  if (!isSyncConfigured()) return null;

  return (
    <div className="mx-auto flex min-h-screen max-w-md items-center bg-slate-50 px-5 py-8">
      <Card className="w-full p-5">
        <div className="flex items-center gap-2 text-primary">
          <Cloud className="h-5 w-5" />
          <p className="text-[11px] font-semibold tracking-wide">TripReceipt Align</p>
        </div>
        <h1 className="mt-4 font-display text-[28px] font-semibold leading-9 text-slate-900">登入</h1>
        <p className="mt-2 text-[13px] leading-6 text-slate-600">
          用 Email 登入後，同一個帳號在不同裝置可以看到同一份資料。
        </p>

        <div className="mt-6 space-y-3">
          <label className="block text-[12px] font-medium text-slate-600">Email
            <Input
              className="mt-1"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>

          {codeSent && (
            <label className="block text-[12px] font-medium text-slate-600">驗證碼
              <Input
                className="mt-1"
                inputMode="numeric"
                placeholder="輸入 6 位數驗證碼"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                autoComplete="one-time-code"
              />
            </label>
          )}

          <div className="flex gap-2">
            <Button
              variant={codeSent ? 'outline' : 'default'}
              className="flex-1"
              disabled={busy || !email}
              onClick={async () => {
                setBusy(true); setError('');
                const res = await signInWithEmail(email.trim());
                setBusy(false);
                if (res.error) setError(res.error); else setCodeSent(true);
              }}
            >
              {codeSent ? '重寄驗證碼' : '寄驗證碼'}
            </Button>
            {codeSent && (
              <Button
                className="flex-1"
                disabled={busy || !email || !code}
                onClick={async () => {
                  setBusy(true); setError('');
                  const res = await verifyOtp(email.trim(), code.trim());
                  setBusy(false);
                  if (res.error) setError(res.error);
                }}
              >
                登入
              </Button>
            )}
          </div>

          {codeSent && <p className="text-[11px] leading-5 text-slate-500">請到 Email 收 6 位數驗證碼，輸入後登入。</p>}
          {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-[12px] text-danger">{error}</p>}
        </div>
      </Card>
    </div>
  );
}
