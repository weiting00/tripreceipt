import { useEffect, useState } from 'react';
import { getUserEmail, getUserId, isSyncConfigured, onAuthChange } from '@/services/syncService';

/** ID（登入Email）是最高層級；旅程顯示一起去讀同一份 auth state。 */
export function useAuthState() {
  const configured = isSyncConfigured();
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) return;
    const load = async () => {
      setAuthed(!!(await getUserId()));
      setEmail(await getUserEmail());
    };
    void load();
    return onAuthChange(() => { void load(); });
  }, [configured]);

  return { configured, authed, email };
}
