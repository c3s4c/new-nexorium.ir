// Browser-side image preparation: decode → resize → compress to WebP → enforce the 512 KB limit.
import { MEDIA_ALLOWED_MIME, MEDIA_MAX_BYTES } from '../shared/constants';

export interface PreparedImage {
  file: File;
  width: number;
  height: number;
  size: number;
  originalSize: number;
  originalWidth: number;
  originalHeight: number;
  mime: string;
}

const MAX_EDGE = 1920;
const MAX_SOURCE_BYTES = 30 * 1024 * 1024;
const QUALITY_STEPS = [0.86, 0.78, 0.7, 0.62, 0.55, 0.5, 0.45];
const SCALE_STEPS = [1, 1, 1, 0.85, 0.85, 0.72, 0.72];

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} بایت`;
  return `${(bytes / 1024).toLocaleString('fa-IR', { maximumFractionDigits: 0 })} کیلوبایت`;
}

interface LoadedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

async function loadImage(file: File): Promise<LoadedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // fall through to <img> decoding
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('خواندن فایل تصویر ناموفق بود. فایل ممکن است خراب یا نامعتبر باشد.'));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function renamedFile(originalName: string, extension: string, blob: Blob): File {
  const base = (originalName || 'image').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80) || 'image';
  return new File([blob], `${base}.${extension}`, { type: blob.type });
}

export async function prepareImage(file: File): Promise<PreparedImage> {
  if (!(MEDIA_ALLOWED_MIME as readonly string[]).includes(file.type)) {
    throw new Error('فرمت فایل مجاز نیست. فقط تصاویر JPEG، PNG و WebP پذیرفته می‌شوند.');
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error('حجم فایل اولیه بیش از ۳۰ مگابایت است. لطفاً تصویر کوچک‌تری انتخاب کنید.');
  }

  const image = await loadImage(file);
  try {
    const originalWidth = image.width;
    const originalHeight = image.height;
    if (!originalWidth || !originalHeight) {
      throw new Error('ابعاد تصویر قابل تشخیص نیست.');
    }

    let width = originalWidth;
    let height = originalHeight;
    if (Math.max(width, height) > MAX_EDGE) {
      const ratio = MAX_EDGE / Math.max(width, height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    // Already-optimised WebP files within all limits are kept untouched.
    if (file.type === 'image/webp' && file.size <= MEDIA_MAX_BYTES && originalWidth <= MAX_EDGE && originalHeight <= MAX_EDGE) {
      return {
        file,
        width: originalWidth,
        height: originalHeight,
        size: file.size,
        originalSize: file.size,
        originalWidth,
        originalHeight,
        mime: file.type,
      };
    }

    let lastSize = 0;
    let lastBlob: Blob | null = null;

    for (let attempt = 0; attempt < QUALITY_STEPS.length; attempt++) {
      const targetW = Math.max(1, Math.round(width * SCALE_STEPS[attempt]));
      const targetH = Math.max(1, Math.round(height * SCALE_STEPS[attempt]));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('مرورگر شما از پردازش تصویر پشتیبانی نمی‌کند. لطفاً از مرورگر دیگری استفاده کنید.');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      // Dark backdrop for formats without alpha support (fallback path only).
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(image.source, 0, 0, targetW, targetH);

      let blob = await canvasToBlob(canvas, 'image/webp', QUALITY_STEPS[attempt]);
      if (!blob) throw new Error('فشرده‌سازی تصویر ناموفق بود. لطفاً تصویر دیگری انتخاب کنید.');

      // Browsers without WebP encoding fall back to JPEG.
      if (blob.type !== 'image/webp') {
        blob = await canvasToBlob(canvas, 'image/jpeg', QUALITY_STEPS[attempt]);
        if (!blob) throw new Error('فشرده‌سازی تصویر ناموفق بود. لطفاً تصویر دیگری انتخاب کنید.');
      }

      lastBlob = blob;
      lastSize = blob.size;
      if (blob.size <= MEDIA_MAX_BYTES) {
        const isWebp = blob.type === 'image/webp';
        const prepared = renamedFile(file.name, isWebp ? 'webp' : 'jpg', blob);
        return {
          file: prepared,
          width: targetW,
          height: targetH,
          size: blob.size,
          originalSize: file.size,
          originalWidth,
          originalHeight,
          mime: prepared.type,
        };
      }
    }

    throw new Error(
      `حجم تصویر پس از بهینه‌سازی (${formatSize(lastSize || lastBlob?.size || 0)}) هنوز بیشتر از حد مجاز ۵۱۲ کیلوبایت است. لطفاً تصویر کوچک‌تر یا کم‌جزئیات‌تری انتخاب کنید.`
    );
  } finally {
    image.close();
  }
}
