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
  const clean = (number || '').replace(/[^0-9]/g, '') || '256700000000';
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${clean}${text}`;
}

/**
 * Upload an image. Uses Supabase Storage when configured, otherwise a
 * data-URL (local demo mode). Validates type + size (max 5 MB).
 * Returns the public URL to store in the database record.
 */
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

  if (supabase) {
    const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false, contentType: file.type });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(file);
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
