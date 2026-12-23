import { MAX_IMAGE_DIMENSION, MEDIA_ALLOWED_MIME, MEDIA_MAX_BYTES } from '../shared/constants';
import type { D1Database, D1Result } from './env';
import { nowIso, sha256Hex, toBase64Url } from './util';
import { ValidationError } from './validation';

export type AllowedMime = (typeof MEDIA_ALLOWED_MIME)[number];

export function toUint8Array(value: unknown): Uint8Array | null {
  if (value == null) return null;
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  if (Array.isArray(value)) return Uint8Array.from(value as number[]);
  if (typeof value === 'object') {
    const record = value as Record<string, number>;
    const keys = Object.keys(record);
    if (keys.length && keys.every((k) => /^\d+$/.test(k))) return Uint8Array.from(keys.map((k) => Number(record[k])));
  }
  return null;
}

export function sniffImageMime(bytes: Uint8Array): AllowedMime | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

function u16be(b: Uint8Array, o: number): number {
  return (b[o] << 8) | b[o + 1];
}

function u32be(b: Uint8Array, o: number): number {
  return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
}

/** Reads intrinsic image dimensions straight from the file header. */
export function readImageDimensions(bytes: Uint8Array, mime: AllowedMime): { width: number; height: number } | null {
  try {
    if (mime === 'image/png') {
      if (bytes.length < 24) return null;
      return { width: u32be(bytes, 16), height: u32be(bytes, 20) };
    }
    if (mime === 'image/jpeg') {
      let i = 2;
      while (i + 9 < bytes.length) {
        if (bytes[i] !== 0xff) {
          i++;
          continue;
        }
        let marker = bytes[i + 1];
        while (marker === 0xff && i + 2 < bytes.length) {
          i++;
          marker = bytes[i + 1];
        }
        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
          i += 2;
          continue;
        }
        if (marker === 0xd9 || marker === 0xda) break;
        const length = u16be(bytes, i + 2);
        if (length < 2) break;
        const isSof =
          (marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf);
        if (isSof) {
          const height = u16be(bytes, i + 5);
          const width = u16be(bytes, i + 7);
          return { width, height };
        }
        i += 2 + length;
      }
      return null;
    }
    if (mime === 'image/webp') {
      const fourcc = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
      if (fourcc === 'VP8X' && bytes.length >= 30) {
        const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
        const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
        return { width, height };
      }
      if (fourcc === 'VP8 ' && bytes.length >= 30) {
        // Simple lossy WebP stores the 14-bit dimensions in little-endian order.
        const width = (bytes[26] | (bytes[27] << 8)) & 0x3fff;
        const height = (bytes[28] | (bytes[29] << 8)) & 0x3fff;
        return { width, height };
      }
      if (fourcc === 'VP8L' && bytes.length >= 25 && bytes[20] === 0x2f) {
        const bits = (bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24)) >>> 0;
        const width = (bits & 0x3fff) + 1;
        const height = ((bits >> 14) & 0x3fff) + 1;
        return { width, height };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function generateMediaId(): string {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  return 'm' + Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface ProcessedUpload {
  bytes: Uint8Array;
  mime: AllowedMime;
  width: number;
  height: number;
  size: number;
  sha256: string;
  originalFilename: string;
}

/** Validates an uploaded image entirely in memory: size, real MIME (magic bytes), dimensions. */
export async function validateUpload(bytes: Uint8Array, filename: string): Promise<ProcessedUpload> {
  if (!bytes || bytes.length === 0) {
    throw new ValidationError('فایل تصویر خالی یا نامعتبر است.', { file: 'فایل تصویر را انتخاب کنید.' });
  }
  if (bytes.length > MEDIA_MAX_BYTES) {
    throw new ValidationError(
      `حجم تصویر پس از بهینه‌سازی ${(bytes.length / 1024).toFixed(0)} کیلوبایت است و از حد مجاز ۵۱۲ کیلوبایت بیشتر است.`,
      { file: 'حجم تصویر باید حداکثر ۵۱۲ کیلوبایت باشد.' }
    );
  }
  const mime = sniffImageMime(bytes);
  if (!mime) {
    throw new ValidationError('فرمت فایل مجاز نیست. فقط تصاویر JPEG، PNG و WebP پذیرفته می‌شوند.', {
      file: 'فقط تصاویر JPEG، PNG و WebP مجاز هستند.',
    });
  }
  const dims = readImageDimensions(bytes, mime);
  if (!dims || dims.width < 1 || dims.height < 1) {
    throw new ValidationError('ساختار فایل تصویر نامعتبر است.', { file: 'فایل تصویر معتبر نیست.' });
  }
  if (dims.width > MAX_IMAGE_DIMENSION || dims.height > MAX_IMAGE_DIMENSION) {
    throw new ValidationError('ابعاد تصویر بیش از حد مجاز است (حداکثر ۶۰۰۰ پیکسل در هر بُعد).', {
      file: 'ابعاد تصویر را کاهش دهید.',
    });
  }
  const cleanName =
    Array.from(filename)
      .map((ch) => (ch.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(ch) ? '_' : ch))
      .join('')
      .slice(0, 200) || 'image';
  return {
    bytes,
    mime,
    width: dims.width,
    height: dims.height,
    size: bytes.length,
    sha256: await sha256Hex(toBase64Url(bytes)),
    originalFilename: cleanName,
  };
}

export async function insertUploadedMedia(
  db: D1Database,
  upload: ProcessedUpload,
  altText: string
): Promise<string> {
  const id = generateMediaId();
  const now = nowIso();
  await db
    .prepare(
      `INSERT INTO media (id, source, original_filename, mime_type, size_bytes, width, height, alt_text, data, url, content_hash, created_at, updated_at)
       VALUES (?, 'upload', ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`
    )
    .bind(id, upload.originalFilename, upload.mime, upload.size, upload.width, upload.height, altText, upload.bytes, upload.sha256, now, now)
    .run();
  return id;
}

export function isAllowedMime(mime: string): mime is AllowedMime {
  return (MEDIA_ALLOWED_MIME as readonly string[]).includes(mime);
}

// Re-export for convenience in routes.
export type { D1Result };
