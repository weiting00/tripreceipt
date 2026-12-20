import { useEffect, useState } from 'react';
import { loadImage } from '@/services/storageService';
import { ensureImageLocal, isSyncConfigured } from '@/services/syncService';

/** 把本機 IndexedDB 裡的 Blob 轉成 object URL；若本機沒有就嘗試從雲端下載。 */
export function useImageUrl(imageId: string | null, version = 0): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imageId) {
      setUrl(null);
      return;
    }
    let alive = true;
    let objectUrl: string | null = null;
    const run = async () => {
      let blob = await loadImage(imageId);
      if (!blob && isSyncConfigured()) {
        await ensureImageLocal(imageId);
        blob = await loadImage(imageId);
      }
      if (!alive || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    };
    void run();
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageId, version]);

  return url;
}
