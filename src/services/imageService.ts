const MAX_EDGE = 1600;
const JPEG_QUALITY = 0.82;
const HEIC = /\.(heic|heif)$/i;

function isHeic(file: Blob, name: string): boolean {
  return HEIC.test(name) || file.type === 'image/heic' || file.type === 'image/heif';
}

function loadBitmap(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(blob).catch(() => loadImageElement(blob));
  }
  return loadImageElement(blob);
}

function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('圖片無法讀取')); };
    img.src = url;
  });
}

function dimension(source: ImageBitmap | HTMLImageElement): { w: number; h: number } {
  return source instanceof HTMLImageElement
    ? { w: source.naturalWidth, h: source.naturalHeight }
    : { w: source.width, h: source.height };
}

function toJpeg(source: ImageBitmap | HTMLImageElement, w: number, h: number): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('無法處理圖片'));
  ctx.drawImage(source as CanvasImageSource, 0, 0, w, h);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('圖片壓縮失敗'));
    }, 'image/jpeg', JPEG_QUALITY);
  });
}

/** HEIC 轉 JPEG、縮到MAX_EDGE、轉成 JPEG，保留小字可讀。 */
export async function prepareImage(file: File): Promise<Blob> {
  let input: Blob = file;
  if (isHeic(file, file.name)) {
    const { default: heic2any } = await import('heic2any');
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    input = Array.isArray(converted) ? converted[0] : converted;
  }

  const bitmap = await loadBitmap(input);
  const { w: originalW, h: originalH } = dimension(bitmap);
  const scale = Math.min(1, MAX_EDGE / Math.max(originalW, originalH));
  const w = Math.max(1, Math.round(originalW * scale));
  const h = Math.max(1, Math.round(originalH * scale));
  const result = await toJpeg(bitmap, w, h);
  if ('close' in bitmap) bitmap.close();
  return result;
}
