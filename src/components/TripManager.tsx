import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useReceiptStore } from '@/store/useReceiptStore';
import type { Trip } from '@/types';

export function TripManager() {
  const { trips, currentTripId, setCurrentTrip, addTrip, updateTrip, deleteTrip } = useReceiptStore();
  const [editing, setEditing] = useState<Trip | null>(null);
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [open, setOpen] = useState(false);

  const startNew = () => {
    setEditing(null);
    setName('');
    setStartDate('');
    setEndDate('');
  };

  const startEdit = (trip: Trip) => {
    setEditing(trip);
    setName(trip.name);
    setStartDate(trip.startDate);
    setEndDate(trip.endDate);
  };

  const save = () => {
    if (!name || !startDate || !endDate) return;
    if (editing) updateTrip(editing.id, { name, startDate, endDate });
    else addTrip({ id: `trip-${Date.now()}`, name, startDate, endDate, jpyToTwd: null });
    startNew();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="管理帳本／新增帳本" className="shrink-0 text-on-surface-variant">
          <Plus className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>管理帳本</DialogTitle>
        <p className="mt-1 font-body text-label-sm text-on-surface-variant">可新增、修改或刪除帳本。刪除帳本會一併刪除它的收據。</p>

        <div className="mt-3 space-y-2">
          {trips.map((trip) => (
            <Card key={trip.id} className={`flex items-center gap-2 p-2.5 ${trip.id === currentTripId ? 'border-primary' : ''}`}>
              <button className="min-w-0 flex-1 text-left" onClick={() => { setCurrentTrip(trip.id); setOpen(false); }}>
                <p className="truncate text-[13px] font-medium">{trip.name}</p>
                <p className="font-body text-label-sm text-on-surface-variant tabular-nums">{trip.startDate} – {trip.endDate}</p>
              </button>
              <Button variant="ghost" size="icon" onClick={() => startEdit(trip)} aria-label="修改帳本">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="text-danger" onClick={() => deleteTrip(trip.id)} aria-label="刪除帳本">
                <Trash2 className="h-4 w-4" />
              </Button>
            </Card>
          ))}
        </div>

        <div className="mt-4 space-y-3 border-t border-outline-variant/30 pt-4">
          <p className="flex items-center gap-1 font-label text-label-lg font-semibold">
            {editing ? <><Pencil className="h-3.5 w-3.5" />修改帳本</> : <><Plus className="h-3.5 w-3.5" />新增帳本</>}
          </p>
          <label className="block font-label text-label-lg text-on-surface-variant">帳本名稱
            <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="例如 2026 年 12 月／京都冬旅" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block font-label text-label-lg text-on-surface-variant">起始日
              <Input className="mt-1" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </label>
            <label className="block font-label text-label-lg text-on-surface-variant">結束日
              <Input className="mt-1" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </label>
          </div>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={save}>{editing ? '儲存修改' : '新增帳本'}</Button>
            {editing && <Button variant="outline" onClick={startNew}>取消</Button>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
