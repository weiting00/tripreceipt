import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useReceiptStore } from '@/store/useReceiptStore';
import { CARD_BRANDS, cleanLast4, normalizeBrand } from '@/logic/cardGrouping';

export function AddCardDialog({
  onAdd,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
  initialName = '',
}: {
  onAdd: (id: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
  initialName?: string;
}) {
  const saveCard = useReceiptStore((s) => s.saveCard);
  const [innerOpen, setInnerOpen] = useState(false);
  const open = controlledOpen ?? innerOpen;
  const setOpen = onOpenChange ?? setInnerOpen;
  const [brand, setBrand] = useState('');
  const [last4, setLast4] = useState('');
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');

  const add = () => {
    const l = cleanLast4(last4);
    if (last4.trim() && !l) {
      setError('卡號末四碼必須是 4 位數字');
      return;
    }
    const b = normalizeBrand(brand);
    if (!b && !l && !name.trim()) {
      setError('請填卡別、卡號或卡片名稱');
      return;
    }
    const id = saveCard(b, l, name);
    setOpen(false);
    setBrand('');
    setLast4('');
    setName('');
    setError('');
    onAdd(id);
  };

  const handleOpenChange = (v: boolean) => {
    setOpen(v);
    if (v) { setName(initialName); setBrand(''); setLast4(''); setError(''); }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!hideTrigger && (
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="新增卡片分組" className="shrink-0">
            <Plus className="h-4 w-4" />
          </Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogTitle>新增卡片分組</DialogTitle>
        <div className="mt-4 space-y-3">
          <label className="block font-label text-label-lg text-on-surface-variant">卡別
            <Select value={brand} onValueChange={setBrand}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="選擇卡別" /></SelectTrigger>
              <SelectContent>
                {CARD_BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
          </label>
          <label className="block font-label text-label-lg text-on-surface-variant">卡號末四碼
            <Input
              className="mt-1"
              inputMode="numeric"
              maxLength={4}
              placeholder="例如 4821（沒有可留空）"
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
          </label>
          <label className="block font-label text-label-lg text-on-surface-variant">卡片名稱
            <Input className="mt-1" placeholder="例如：玉山 Mastercard（沒填用卡別 + 卡號）" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          {error && <p className="text-[12px] text-danger">{error}</p>}
        </div>
        <div className="sticky bottom-0 -mx-5 -mb-5 mt-5 border-t border-surface-container-low bg-surface-container-lowest px-5 pb-5 pt-3">
          <Button className="w-full" onClick={add}>新增分組</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
