import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { hashPassword, isValidUsername, validatePasswordStrength, verifyPassword } from '../../src/server/auth';
import {
  generateMediaId,
  readImageDimensions,
  sniffImageMime,
  toUint8Array,
  validateUpload,
} from '../../src/server/media';
import { MEDIA_MAX_BYTES } from '../../src/shared/constants';

describe('password hashing (PBKDF2-SHA256, Workers WebCrypto)', () => {
  it('hashes and verifies passwords without storing plaintext', async () => {
    const hash = await hashPassword('Correct-Horse-9');
    expect(hash).toMatch(/^pbkdf2_sha256\$100000\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/);
    expect(hash).not.toContain('Correct-Horse-9');
    expect(await verifyPassword('Correct-Horse-9', hash)).toBe(true);
    expect(await verifyPassword('wrong-password-1', hash)).toBe(false);
  });

  it('uses a unique salt per hash', async () => {
    const a = await hashPassword('Same-Password-123');
    const b = await hashPassword('Same-Password-123');
    expect(a).not.toBe(b);
    expect(await verifyPassword('Same-Password-123', b)).toBe(true);
  });

  it('rejects malformed hashes', async () => {
    expect(await verifyPassword('x', '')).toBe(false);
    expect(await verifyPassword('x', 'plain-text-password')).toBe(false);
    expect(await verifyPassword('x', 'pbkdf2_sha256$1$abc$def')).toBe(false);
  });

  it('enforces password strength and username rules', () => {
    expect(validatePasswordStrength('short1a')).not.toBeNull();
    expect(validatePasswordStrength('alllettersnodigits')).not.toBeNull();
    expect(validatePasswordStrength('1234567890123')).not.toBeNull();
    expect(validatePasswordStrength('StrongPass123')).toBeNull();
    expect(isValidUsername('admin')).toBe(true);
    expect(isValidUsername('nexorium_admin.1')).toBe(true);
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('نام کاربری')).toBe(false);
  });
});

describe('media validation & image dimension parsing', () => {
  it('generates immutable-looking media ids', () => {
    const a = generateMediaId();
    const b = generateMediaId();
    expect(a).toMatch(/^m[a-f0-9]{18}$/);
    expect(a).not.toBe(b);
  });

  it('sniffs and measures PNG, JPEG and WebP buffers', async () => {
    const png = await sharp({ create: { width: 40, height: 30, channels: 4, background: { r: 10, g: 20, b: 30, alpha: 1 } } }).png().toBuffer();
    const jpeg = await sharp({ create: { width: 64, height: 48, channels: 3, background: { r: 10, g: 20, b: 30 } } }).jpeg().toBuffer();
    const webp = await sharp({ create: { width: 80, height: 50, channels: 4, background: { r: 10, g: 20, b: 30, alpha: 0.5 } } }).webp().toBuffer();
    // Opaque images produce a simple lossy "VP8 " chunk (little-endian dimensions).
    const webpSimple = await sharp({ create: { width: 120, height: 80, channels: 4, background: { r: 20, g: 140, b: 240, alpha: 1 } } })
      .webp({ quality: 82 })
      .toBuffer();
    expect(Buffer.from(webpSimple).subarray(12, 16).toString()).toBe('VP8 ');
    expect(readImageDimensions(new Uint8Array(webpSimple), 'image/webp')).toEqual({ width: 120, height: 80 });

    expect(sniffImageMime(new Uint8Array(png))).toBe('image/png');
    expect(sniffImageMime(new Uint8Array(jpeg))).toBe('image/jpeg');
    expect(sniffImageMime(new Uint8Array(webp))).toBe('image/webp');

    expect(readImageDimensions(new Uint8Array(png), 'image/png')).toEqual({ width: 40, height: 30 });
    expect(readImageDimensions(new Uint8Array(jpeg), 'image/jpeg')).toEqual({ width: 64, height: 48 });
    expect(readImageDimensions(new Uint8Array(webp), 'image/webp')).toEqual({ width: 80, height: 50 });

    const upload = await validateUpload(new Uint8Array(webp), 'sample.webp');
    expect(upload.mime).toBe('image/webp');
    expect(upload.width).toBe(80);
    expect(upload.height).toBe(50);
  });

  it('rejects files larger than 512 KB', async () => {
    const oversize = new Uint8Array(MEDIA_MAX_BYTES + 1);
    oversize.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    await expect(validateUpload(oversize, 'big.png')).rejects.toThrow(/۵۱۲/);
  });

  it('rejects non-image content regardless of filename', async () => {
    const html = new TextEncoder().encode('<!doctype html><script>alert(1)</script>'.repeat(10));
    expect(sniffImageMime(html)).toBeNull();
    await expect(validateUpload(html, 'fake.png')).rejects.toThrow(/فرمت/);
  });

  it('rejects truncated/empty images', async () => {
    await expect(validateUpload(new Uint8Array(), 'empty.png')).rejects.toThrow();
    const headerOnly = new Uint8Array(16);
    headerOnly.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    await expect(validateUpload(headerOnly, 'tiny.png')).rejects.toThrow();
  });

  it('converts D1 BLOB representations to bytes', () => {
    const source = new Uint8Array([1, 2, 3, 255]);
    expect(Array.from(toUint8Array([1, 2, 3, 255])!)).toEqual([1, 2, 3, 255]);
    expect(Array.from(toUint8Array(source.buffer)!)).toEqual([1, 2, 3, 255]);
    expect(Array.from(toUint8Array(source)!)).toEqual([1, 2, 3, 255]);
    expect(Array.from(toUint8Array({ 0: 1, 1: 2, 2: 3, 3: 255 })!)).toEqual([1, 2, 3, 255]);
    expect(toUint8Array(null)).toBeNull();
  });
});
