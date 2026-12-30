import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Camera, ChevronLeft, ImagePlus, Loader2, Pencil, Receipt as ReceiptIcon, Trash2 } from 'lucide-react';
import type { Card, PaymentType, ReceiptItem, TxType } from '@/types';
import { formatTwd, hasDcc, isDuplicate, isMissingCard, isMissingLast4, receiptDisplayAmount } from '@/logic/calcEngine';
import {
  CARD_BRANDS,
  NO_BRAND,
  cleanLast4,
  defaultCardName,
  normalizeBrand,
} from '@/logic/cardGrouping';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card as UiCard } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useImageUrl } from '@/hooks/useImageUrl';
import { useReceiptStore } from '@/store/useReceiptStore';
import { AddCardDialog } from '@/components/AddCardDialog';

interface ReceiptCardProps {
  item: ReceiptItem;
  allItems: ReceiptItem[];
  cards: Card[];
  mode?: 'receipts' | 'reconcile';
  highlighted?: boolean;
  onDelete?: (id: string) => void;
  onEdit?: (id: string) => void;
  onUpdate?: (id: string, patch: Partial<ReceiptItem>) => void;
  onRerecognize?: (id: string) => Promise<ReceiptItem | void>;
}

const paymentLabels: Record<PaymentType, string> = {
  CREDIT_CARD: '信用卡',
  IC_CARD: '交通卡',
  E_PAY: '電子支付',
  CASH: '現金',
  UNKNOWN: '未知',
};

const txLabels: Record<TxType, string> = {
  PURCHASE: '消費',
  TOPUP: '儲值',
  REFUND: '退款',
};

export function StatusBadges({ item, allItems, highlighted }: { item: ReceiptItem; allItems: ReceiptItem[]; highlighted?: boolean }) {
  const badges: React.ReactNode[] = [];
  if (highlighted) badges.push(<Badge key="recent" variant="default">剛更新</Badge>);
  if (item.status === 'FAILED') badges.push(<Badge key="failed" variant="danger">解析失敗</Badge>);
  if (item.status === 'PENDING') badges.push(<Badge key="pending" variant="warn">等待中</Badge>);
  if (item.confidence === 'LOW' && !item.ocrConfirmed && item.status !== 'FAILED') badges.push(<Badge key="low" variant="warn">低信心</Badge>);
  if (isMissingCard(item)) badges.push(<Badge key="missing" variant="warn">缺卡別</Badge>);
  if (isMissingLast4(item)) badges.push(<Badge key="missing4" variant="warn">缺卡號末四碼</Badge>);
  if (hasDcc(item)) badges.push(<Badge key="dcc" variant="neutral">台幣結帳 {formatTwd(item.dccTwd ?? 0)}・已計入估算</Badge>);
  if (item.txType === 'REFUND') badges.push(<Badge key="refund" variant="success">退款</Badge>);
  if (allItems.some((other) => isDuplicate(item, other))) badges.push(<Badge key="dup" variant="warn">疑似重複</Badge>);
  return <>{badges}</>;
}

export function ReceiptEditor({
  item,
  cards,
  photoVersion = 0,
  onUpdate,
  onRerecognize,
  onReplacePhoto,
  onDelete,
  onClose,
  isNew = false,
}: {
  item: ReceiptItem;
  cards: Card[];
  photoVersion?: number;
  isNew?: boolean;
  onUpdate?: (id: string, patch: Partial<ReceiptItem>) => void;
  onRerecognize?: (id: string) => Promise<ReceiptItem | void>;
  onReplacePhoto?: (id: string, file: File) => Promise<ReceiptItem | void>;
  onDelete?: (id: string) => void;
  onClose: () => void;
}) {
  const saveCard = useReceiptStore((s) => s.saveCard);
  const updateCard = useReceiptStore((s) => s.updateCard);
  const markRecent = useReceiptStore((s) => s.markRecent);
  const splitLinked = useReceiptStore((s) => s.splitExpenses.some((e) => e.sourceReceiptId === item.id));
  const pay = item.payments[0];
  const initialBrand = normalizeBrand(pay?.providerName);
  const initialCard = cards.find((c) => c.id === pay?.cardId);
  const [date, setDate] = useState(item.date ?? '');
  const [time, setTime] = useState(item.time ?? '');
  const [dateError, setDateError] = useState('');
  const [timeError, setTimeError] = useState('');
  const [merchant, setMerchant] = useState(item.merchantZh);
  const [amount, setAmount] = useState(String(item.dccTwd ?? item.totalJpy ?? ''));
  const [amountCurrency, setAmountCurrency] = useState<'JPY' | 'TWD'>(item.dccTwd !== null ? 'TWD' : 'JPY');
  const [txType, setTxType] = useState<TxType>(item.txType);
  const [type, setType] = useState<PaymentType>(pay?.type ?? 'UNKNOWN');
  const [brand, setBrand] = useState<string>(initialBrand || NO_BRAND);
  const [last4, setLast4] = useState(pay?.printedLast4 ?? '');
  const [cardName, setCardName] = useState(
    initialCard && initialCard.nickname !== defaultCardName(initialBrand, pay?.printedLast4 ?? null)
      ? initialCard.nickname
      : '',
  );
  const [provider, setProvider] = useState(pay?.type === 'CREDIT_CARD' ? '' : (pay?.providerName ?? ''));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [pickedCard, setPickedCard] = useState(initialCard?.id ?? '__none__');
  const [addCardOpen, setAddCardOpen] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const imageUrl = useImageUrl(item.imageId, photoVersion);

  const syncFrom = (next: ReceiptItem) => {
    const p = next.payments[0];
    const b = normalizeBrand(p?.providerName);
    const card = cards.find((c) => c.id === p?.cardId);
    setDate(next.date ?? '');
    setTime(next.time ?? '');
    setDateError('');
    setTimeError('');
    setMerchant(next.merchantZh);
    setAmount(String(next.dccTwd ?? next.totalJpy ?? ''));
    setAmountCurrency(next.dccTwd !== null ? 'TWD' : 'JPY');
    setTxType(next.txType);
    setType(p?.type ?? 'UNKNOWN');
    setBrand(b || NO_BRAND);
    setLast4(p?.printedLast4 ?? '');
    setCardName(card && card.nickname !== defaultCardName(b, p?.printedLast4 ?? null) ? card.nickname : '');
    setProvider(p?.type === 'CREDIT_CARD' ? '' : (p?.providerName ?? ''));
    setPickedCard(card?.id ?? '__none__');
  };

  const rerecognize = async () => {
    if (!onRerecognize || !item.imageId || busy) return;
    setBusy(true);
    setNotice('');
    try {
      const next = await onRerecognize(item.id);
      if (next) syncFrom(next);
      setNotice('已重新辨識');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : '重新辨識失敗');
    } finally {
      setBusy(false);
    }
  };

  /** 後來找到刷卡單／明細單：換照片並用新照片重新辨識，異常狀態會重新計算。 */
  const replacePhoto = async (file: File | undefined) => {
    if (!file || !onReplacePhoto || busy) return;
    setBusy(true);
    setNotice('');
    try {
      const next = await onReplacePhoto(item.id, file);
      if (next) syncFrom(next);
      setNotice('已用新照片重新辨識');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : '上傳照片失敗');
    } finally {
      setBusy(false);
    }
  };

  /** 原生 date/time 已經會擋格式；這裡保留一道防線，並把錯誤顯示在欄位下方。 */
  const dateMessage = (v: string) => (v && !/^\d{4}-\d{2}-\d{2}$/.test(v) ? '請選擇有效日期，或填 YYYY-MM-DD' : '');
  const timeMessage = (v: string) => (v && !/^\d{2}:\d{2}$/.test(v) ? '請選擇有效時間，或填 HH:mm' : '');

  const save = (): boolean => {
    const dError = dateMessage(date);
    const tError = timeMessage(time);
    setDateError(dError);
    setTimeError(tError);
    if (dError || tError) return false;

    let cardId: string | null = null;
    let printedLast4: string | null = cleanLast4(last4);
    let providerName: string | null = null;

    if (type === 'CREDIT_CARD') {
      if (last4.trim() && !printedLast4) {
        setNotice('卡號末四碼必須是 4 位數字，看不清請留空');
        return false;
      }
      const b = brand === NO_BRAND ? '' : normalizeBrand(brand);
      const picked = pickedCard !== '__none__' ? cards.find((c) => c.id === pickedCard) : null;
      if (picked) {
        // 使用者明確選了卡片群組：以該群組為準，不用末四碼反推到別張卡。
        cardId = picked.id;
        const name = cardName.trim();
        if (name) updateCard(picked.id, { nickname: name, brand: b || picked.brand });
        else if (b && b !== picked.brand) updateCard(picked.id, { brand: b });
        providerName = b || picked.brand || null;
      } else if (b || printedLast4) {
        cardId = saveCard(b, printedLast4, cardName);
        providerName = b || null;
      } else {
        providerName = b || null;
      }
    } else if (type === 'IC_CARD' || type === 'E_PAY') {
      providerName = provider.trim() || null;
      printedLast4 = null;
    }

    const num = amount === '' ? null : Number(amount);
    const totalJpy = amountCurrency === 'JPY' ? num : (item.totalJpy ?? null);
    const dccTwd = amountCurrency === 'TWD' ? num : null;

    onUpdate?.(item.id, {
      date: date || null,
      time: time || null,
      merchantZh: merchant,
      totalJpy,
      dccTwd,
      txType,
      status: 'PARSED',
      ocrConfirmed: true,
      payments: [{
        type,
        cardId,
        printedLast4,
        providerName,
        amountJpy: totalJpy ?? item.totalJpy ?? 0,
      }],
    });
    markRecent(item.id);
    onClose();
    return true;
  };

  const currentBrand = brand === NO_BRAND ? '' : normalizeBrand(brand);
  const placeholderName = defaultCardName(currentBrand, last4.trim() || item.payments[0]?.printedLast4 || null);

  return (
    <div className="fixed inset-0 z-50 bg-surface-container-low">
      <div className="mx-auto flex h-full max-w-md flex-col bg-surface-container-low">
        <div className="flex items-center gap-2 bg-surface-container-lowest px-4 py-3">
          <Button variant="ghost" size="icon" aria-label="返回" onClick={onClose}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <h2 className="font-title text-title-lg text-on-surface">{isNew ? '新增明細' : '編輯收據'}</h2>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 py-5 pb-28">
          {!isNew && (
            <div className="rounded-lg bg-surface p-4">
              <div className="flex items-center gap-3">
                {imageUrl ? (
                  <img src={imageUrl} alt="收據照片" className="h-14 w-14 shrink-0 rounded-lg bg-surface-container object-cover" />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant">
                    <ReceiptIcon className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-body text-body-md font-medium text-on-surface">{item.merchantRaw || '未辨識'}</p>
                  <p className="font-body text-label-sm text-on-surface-variant">{item.imageId ? '照片已存於本機' : '這筆沒有照片'}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  className="h-10 px-2 text-[12px]"
                  disabled={busy || !onReplacePhoto}
                  onClick={() => photoInputRef.current?.click()}
                >
                  <ImagePlus className="h-4 w-4 shrink-0" />重新上傳照片
                </Button>
                <Button
                  variant="outline"
                  className="h-10 px-2 text-[12px]"
                  disabled={busy || !item.imageId || !onRerecognize}
                  onClick={() => void rerecognize()}
                >
                  {busy ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <Camera className="h-4 w-4 shrink-0" />}
                  {busy ? '辨識中…' : 'AI 重新辨識'}
                </Button>
              </div>
              <p className="mt-1.5 font-body text-label-sm text-on-surface-variant">
                {notice || '找到刷卡單／明細單可重新上傳；手改過的欄位不會被覆蓋，照片會送往 Google 辨識。'}
              </p>
            </div>
          )}

          <div className="mt-4 space-y-4">
            <label className="block font-label text-label-lg text-on-surface-variant">中文店名
              <Input className="mt-1" value={merchant} onChange={(e) => setMerchant(e.target.value)} />
            </label>
            <div className="space-y-3">
              <div className="min-w-0">
                <label htmlFor="receipt-date" className="block font-label text-label-lg text-on-surface-variant">消費日期（看不清可留空）</label>
                <Input
                  id="receipt-date"
                  type="date"
                  aria-invalid={!!dateError}
                  className={cn('mt-1 block w-full min-w-0 max-w-full text-[13px]', dateError && 'border-danger focus-visible:ring-danger')}
                  value={date}
                  onChange={(e) => { setDate(e.target.value); setDateError(''); }}
                  onBlur={() => setDateError(dateMessage(date))}
                />
                {dateError && <p className="mt-1 text-[12px] text-danger">{dateError}</p>}
              </div>
              <div className="min-w-0">
                <label htmlFor="receipt-time" className="block font-label text-label-lg text-on-surface-variant">時間（看不清可留空）</label>
                <Input
                  id="receipt-time"
                  type="time"
                  aria-invalid={!!timeError}
                  className={cn('mt-1 block w-full min-w-0 max-w-full text-[13px]', timeError && 'border-danger focus-visible:ring-danger')}
                  value={time}
                  onChange={(e) => { setTime(e.target.value); setTimeError(''); }}
                  onBlur={() => setTimeError(timeMessage(time))}
                />
                {timeError && <p className="mt-1 text-[12px] text-danger">{timeError}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 font-label text-label-lg text-on-surface-variant">金額 <ArrowLeftRight className="h-3 w-3 text-on-surface-variant" /></span>
                <Tabs
                  value={amountCurrency}
                  onValueChange={(v) => {
                    const next = v as 'JPY' | 'TWD';
                    setAmountCurrency(next);
                    setAmount(next === 'JPY' ? (item.totalJpy !== null ? String(item.totalJpy) : '') : (item.dccTwd !== null ? String(item.dccTwd) : ''));
                  }}
                  className="ml-auto w-auto"
                >
                  <TabsList className="p-0.5">
                    <TabsTrigger value="JPY" className="px-2.5">¥ 日圓</TabsTrigger>
                    <TabsTrigger value="TWD" className="px-2.5">NT$ 台幣</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
              <Input className="block w-full" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={amountCurrency === 'JPY' ? '日圓金額' : '台幣金額'} />
              <p className="font-body text-label-sm text-on-surface-variant">用台幣結帳就切到「台幣」，這筆會直接計入估算。</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block font-label text-label-lg text-on-surface-variant">類型
                <Select value={txType} onValueChange={(v) => setTxType(v as TxType)}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(txLabels) as TxType[]).map((k) => <SelectItem key={k} value={k}>{txLabels[k]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </label>
              <label className="block font-label text-label-lg text-on-surface-variant">付款方式
                <Select value={type} onValueChange={(v) => setType(v as PaymentType)}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(paymentLabels) as PaymentType[]).map((k) => <SelectItem key={k} value={k}>{paymentLabels[k]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </label>
            </div>

            {type === 'CREDIT_CARD' && (
              <div className="space-y-3">
                <label className="block font-label text-label-lg text-on-surface-variant">卡別
                  <Select value={brand} onValueChange={setBrand}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="未辨識" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_BRAND}>未辨識</SelectItem>
                      {CARD_BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </label>
                <label className="block font-label text-label-lg text-on-surface-variant">卡號末四碼
                  <Input
                    className="mt-1"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="收據有明確印才填，例如 4821"
                    value={last4}
                    onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  />
                </label>
                <div className="border-t border-outline-variant/40 pt-3">
                  <label className="block font-label text-label-lg text-on-surface-variant">卡片名稱
                    <Select
                      value={pickedCard}
                      onValueChange={(cardId) => {
                        if (cardId === '__none__') {
                          setAddCardOpen(true);
                          return;
                        }
                        setPickedCard(cardId);
                        const c = cards.find((x) => x.id === cardId);
                        if (!c) return;
                        setBrand(c.brand || NO_BRAND);
                        // 不代填末四碼：同一卡片名稱可能對應多個卡號（含虛擬卡）。
                        setCardName(c.nickname === defaultCardName(c.brand, c.last4) ? '' : c.nickname);
                      }}
                    >
                      <SelectTrigger className="mt-1"><SelectValue placeholder="選擇已有卡片" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">＋ 新增卡片分組…</SelectItem>
                        {cards.map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.nickname || defaultCardName(c.brand, c.last4)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </label>
                  <AddCardDialog
                    open={addCardOpen}
                    onOpenChange={setAddCardOpen}
                    hideTrigger
                    initialName={cardName}
                    onAdd={(id) => {
                      const c = useReceiptStore.getState().cards.find((x) => x.id === id);
                      setPickedCard(id);
                      if (c) {
                        setBrand(c.brand || NO_BRAND);
                        setCardName(c.nickname === defaultCardName(c.brand, c.last4) ? '' : c.nickname);
                      }
                    }}
                  />
                </div>
              </div>
            )}
            {(type === 'IC_CARD' || type === 'E_PAY') && (
              <label className="block font-label text-label-lg text-on-surface-variant">卡片／支付工具名稱
                <Input
                  className="mt-1"
                  placeholder="例如 Suica、LINE Pay"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                />
              </label>
            )}
          </div>
        </div>

        <div className="bg-surface-container-lowest px-5 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
          <div className="flex gap-2">
            {!isNew && onDelete && (
              <Button
                variant="outline"
                className="border-danger/20 text-danger hover:bg-danger-soft"
                onClick={() => {
                  if (!splitLinked && !window.confirm('刪除這筆明細？')) return;
                  onDelete(item.id);
                  onClose();
                }}
              >
                刪除
              </Button>
            )}
            <Button className="flex-1" onClick={() => save()}>{isNew ? '新增明細' : '儲存修改'}</Button>
          </div>
        </div>
      </div>

      {/* 原生檔案選擇器：桌機是檔案視窗，手機由系統問拍照／相簿／檔案。 */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*,.heic,.heif"
        className="hidden"
        onChange={(e) => { void replacePhoto(e.target.files?.[0]); e.target.value = ''; }}
      />
    </div>
  );
}

/** 列表上直接講「交通卡 Suica / 現金 / 信用卡 4821」，不要把非信用卡的名字拿去當卡別正規化。 */
export function paymentSummary(item: ReceiptItem, cards: Card[]): string {
  const parts: string[] = [];
  for (const pay of item.payments) {
    if (pay.type === 'CREDIT_CARD') {
      const card = cards.find((c) => c.id === pay.cardId);
      const name = card?.nickname || defaultCardName(pay.providerName ?? '', pay.printedLast4) || '';
      // 避免只顯示「其他」讓人看不出是信用卡還是現金/交通卡。
      parts.push(name && name !== '其他' ? name : '信用卡');
    } else if (pay.type === 'IC_CARD' || pay.type === 'E_PAY') {
      parts.push(pay.providerName ? `${paymentLabels[pay.type]} ${pay.providerName}` : paymentLabels[pay.type]);
    } else {
      parts.push(paymentLabels[pay.type]);
    }
  }
  return [...new Set(parts)].join('、');
}

export function ReceiptCard({
  item,
  allItems,
  cards,
  mode = 'receipts',
  highlighted = false,
  onUpdate,
  onRerecognize,
  onDelete,
  onEdit,
}: ReceiptCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (highlighted) cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [highlighted]);
  const paymentLabel = paymentSummary(item, cards);
  const amount = receiptDisplayAmount(item);

  return (
    <UiCard
      ref={cardRef}
      className={cn(
        'overflow-hidden scroll-mt-3',
        item.reviewed && mode === 'reconcile' && 'bg-success-container/40',
        highlighted && 'bg-mushikuriiro-container/70 ring-1 ring-primary/20',
      )}
    >
      <div className="p-4" onClick={() => onEdit?.(item.id)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEdit?.(item.id); } }}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-title text-title-md text-on-surface">
              {item.merchantZh || item.merchantRaw || '未辨識'}
            </p>
            <p className="mt-0.5 font-mono text-label-sm text-on-surface-variant tabular-nums">{item.date ?? '----'} {item.time ?? ''}</p>
          </div>
          <span className="shrink-0 font-mono text-mono-md font-medium text-on-surface tabular-nums">{amount}</span>
        </div>
        <div className="mt-1 flex items-end justify-between gap-2">
          <p className="min-w-0 font-body text-label-sm text-on-surface-variant">
            {txLabels[item.txType]}{paymentLabel ? ` · ${paymentLabel}` : ''}
          </p>
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-on-surface-variant" aria-hidden="true">
            <Pencil className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1">
          <StatusBadges item={item} allItems={allItems} highlighted={highlighted} />
        </div>
      </div>
    </UiCard>
  );
}
