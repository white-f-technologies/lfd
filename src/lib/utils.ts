import { supabase } from './supabase';

export function formatDate(iso?: string) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return '-'; }
}

export function formatDateTime(iso?: string) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return '-'; }
}

export function whatsappLink(number: string, message?: string) {
  let digits = (number || '').replace(/[^0-9]/g, '');
  // Normalise local Ugandan numbers: 0786... -> 256786... (wa.me needs intl format)
  if (digits.startsWith('0') && digits.length === 10) digits = '256' + digits.slice(1);
  const clean = digits || '256700000000';
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${clean}${text}`;
}

/**
 * Upload an image. Uses Supabase Storage when configured, otherwise a
 * data-URL (local demo mode). Validates type + size (max 5 MB).
 * Returns the public URL to store in the database record.
 */
/** Downscales oversized photos (max 1600px, JPEG/WebP re-encoded) before upload so pages stay fast. */
async function prepareImage(file: File): Promise<File> {
  if (file.type === 'image/gif') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = Math.max(bitmap.width, bitmap.height);
    if (maxDim <= 1600 && file.size <= 500 * 1024) { bitmap.close(); return file; }
    const scale = Math.min(1, 1600 / maxDim);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) { bitmap.close(); return file; }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const targetType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(resolve, targetType, targetType === 'image/png' ? undefined : 0.82));
    if (!blob) return file;
    const newExt = targetType === 'image/png' ? 'png' : 'jpg';
    const name = file.name.replace(/\.[^.]+$/, '') + '.' + newExt;
    return new File([blob], name, { type: blob.type, lastModified: file.lastModified });
  } catch {
    return file;
  }
}

export async function uploadImage(file: File, bucket = 'site-assets'): Promise<string> {
  // SVG is intentionally excluded: uploaded SVGs can carry embedded script
  // (stored-XSS risk). Raster formats only.
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!allowed.includes(file.type) || !ext || !allowedExts.includes(ext)) {
    throw new Error('Please choose an image file (JPG, PNG, WebP or GIF).');
  }
  if (file.size > 5 * 1024 * 1024) throw new Error('Image is larger than 5 MB. Please choose a smaller image.');

  const prepared = await prepareImage(file);
  if (supabase) {
    const ext = prepared.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, prepared, { upsert: false, contentType: prepared.type });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(prepared);
  });
}

/** UUID for rows that will be stored in Postgres (uuid primary keys). */
export function newDbId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : createFallbackId();
}
function createFallbackId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export const FONT_SCALE_KEY = 'lfd_font_scale';

/** Text-size preference (85%..125%), applied to the root font size. */
export function applyFontScale(pct: number) {
  const clamped = Math.min(125, Math.max(85, Math.round(pct)));
  document.documentElement.style.fontSize = `${(16 * clamped) / 100}px`;
  try { localStorage.setItem(FONT_SCALE_KEY, String(clamped)); } catch { /* ignore */ }
  return clamped;
}

export function storedFontScale(): number {
  try {
    const v = Number(localStorage.getItem(FONT_SCALE_KEY));
    return v >= 85 && v <= 125 ? v : 100;
  } catch { return 100; }
}

/** Point the browser tab favicon at the administrator-uploaded icon, if any. */
export function applyFavicon(url?: string) {
  if (!url) return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = url;
}

export function initials(name: string) {
  return (name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?';
}
