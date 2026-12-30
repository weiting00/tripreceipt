import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useReceiptStore } from '@/store/useReceiptStore';
import type { Companion } from '@/types';

interface Props {
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
}

export function CompanionDialog({ open: controlledOpen, onOpenChange }: Props = {}) {
  const companions = useReceiptStore((s) => s.companions);
  const splitExpenses = useReceiptStore((s) => s.splitExpenses);
  const settlements = useReceiptStore((s) => s.settlements);
  const currentTripId = useReceiptStore((s) => s.currentTripId);
  const addCompanion = useReceiptStore((s) => s.addCompanion);
  const setCompanionArchived = useReceiptStore((s) => s.setCompanionArchived);
  const deleteCompanion = useReceiptStore((s) => s.deleteCompanion);

  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (v: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(v);
    onOpenChange?.(v);
    if (!v) { setName(''); setError(''); }
  };
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const tripCompanions = companions.filter((c) => c.tripId === currentTripId);

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) { setError('請輸入名字'); return; }
    if (tripCompanions.some((c) => c.name === trimmed)) { setError('這個名字已經存在'); return; }
    addCompanion(currentTripId, trimmed);
    setName('');
    setError('');
  };

  const toggle = (c: Companion) => {
    if (c.archived) { setCompanionArchived(c.id, false); return; }
    const used = splitExpenses.some((e) => e.tripId === currentTripId
      && (e.paidBy === c.id || e.participants.includes(c.id)))
      || settlements.some((s) => s.tripId === currentTripId && (s.fromId === c.id || s.toId === c.id));
    if (used) setCompanionArchived(c.id, true);
    else deleteCompanion(c.id);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {controlledOpen === undefined && (
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">旅伴</Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogTitle>旅伴</DialogTitle>
        <div className="mt-4 space-y-2">
          {tripCompanions.length === 0 && <p className="font-body text-label-sm text-on-surface-variant">還沒有旅伴</p>}
          {tripCompanions.map((c) => (
            <Card key={c.id} className="flex items-center gap-2 p-3">
              <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{c.name}</span>
              {c.archived && <Badge variant="neutral">已停用</Badge>}
              <Button variant="ghost" size="sm" onClick={() => toggle(c)} aria-label={c.archived ? `啟用 ${c.name}` : `移除 ${c.name}`}>
                {c.archived ? '啟用' : '移除'}
              </Button>
            </Card>
          ))}
        </div>
        <div className="mt-4 space-y-2 border-t border-outline-variant/30 pt-4">
          <label className="block font-label text-label-lg text-on-surface-variant">新增旅伴
            <Input
              className="mt-1"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              placeholder="名字"
            />
          </label>
          {error && <p className="text-[12px] text-danger">{error}</p>}
          <Button className="w-full" onClick={save}><Plus className="h-4 w-4" />新增旅伴</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
