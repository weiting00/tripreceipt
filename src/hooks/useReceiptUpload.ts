import { useCallback, useState } from 'react';
import { useReceiptStore } from '@/store/useReceiptStore';
import { prepareImage } from '@/services/imageService';
import { saveImage } from '@/services/storageService';
import { applyDraft, getProvider } from '@/services/aiService';
import type { ReceiptItem } from '@/types';

function newId(prefix: string): string {
  return `${prefix}-${typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

/** 收據頁與對帳頁共用同一個上傳/辨識流程，避免不同入口行為不一致。 */
export function useReceiptUpload() {
  const {
    currentTripId, addReceipts, setReceiptStatus, replaceReceipt, markRecent,
  } = useReceiptStore();
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState('');

  const handleFiles = useCallback(async (files: FileList | File[], onUploaded?: (ids: string[]) => void) => {
    const chosen = Array.from(files).filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
    if (chosen.length === 0) return;
    setError('');

    const pending: ReceiptItem[] = chosen.map((file) => ({
      id: newId('r'), tripId: currentTripId, imageId: newId('img'),
      source: 'OCR', status: 'PENDING', txType: 'PURCHASE',
      date: null, time: null, merchantRaw: file.name, merchantZh: '辨識中…', summaryZh: '',
      totalJpy: null, dccTwd: null, payments: [], confidence: 'LOW',
      ocrConfirmed: false, manuallyEdited: false, reviewed: false,
    }));
    addReceipts(pending);
    setUploading((n) => n + pending.length);
    const provider = getProvider();

    let lastRecognizedId: string | null = null;
    for (const [index, item] of pending.entries()) {
      try {
        const blob = await prepareImage(chosen[index]);
        await saveImage(item.imageId!, blob);
        const draft = await provider.parseReceipt(blob);
        replaceReceipt(item.id, applyDraft(item, draft));
        lastRecognizedId = item.id;
        setError('');
      } catch (err) {
        setReceiptStatus(item.id, 'FAILED');
        setError(err instanceof Error ? err.message : '辨識失敗');
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (lastRecognizedId) markRecent(lastRecognizedId);
    onUploaded?.(pending.map((i) => i.id));
  }, [currentTripId, addReceipts, setReceiptStatus, replaceReceipt, markRecent]);

  return { uploading, error, setError, handleFiles };
}
