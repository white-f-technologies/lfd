import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, Trash2, ImagePlus, Loader2 } from 'lucide-react';
import { uploadImage } from '../../lib/utils';

export function Modal({ open, title, onClose, children, wide = false }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-navy/60" onClick={onClose} />
      <div className={`relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-lift sm:rounded-2xl ${wide ? 'max-w-3xl' : 'max-w-xl'}`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-extrabold text-navy">{title}</h2>
          <button onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1.5 text-slate-500 hover:bg-mist hover:text-navy"><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel, busy }: {
  open: boolean; title: string; message: string; confirmLabel?: string;
  onConfirm: () => void; onCancel: () => void; busy?: boolean;
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p className="text-sm leading-relaxed text-slate-600">{message}</p>
      <div className="mt-6 flex justify-end gap-2.5">
        <button className="btn-outline" onClick={onCancel} disabled={busy}>Cancel</button>
        <button className="btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-navy">
      <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-brand-500' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
      {label}: <span className={checked ? 'font-bold text-brand-700' : 'text-slate-500'}>{checked ? 'On' : 'Off'}</span>
    </label>
  );
}

export function StatusBadge({ published }: { published: boolean }) {
  return <span className={`badge ${published ? 'bg-green-50 text-green-700 ring-1 ring-green-200' : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'}`}>{published ? 'Published' : 'Draft'}</span>;
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: React.ReactNode }) {
  return (
    <div className="card px-6 py-14 text-center">
      <ImagePlus className="mx-auto h-10 w-10 text-slate-300" />
      <p className="mt-3 font-bold text-navy">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function AdminPageHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Toast({ toast }: { toast: { kind: 'success' | 'error'; message: string } | null }) {
  if (!toast) return null;
  return (
    <div role="status" className={`fixed bottom-5 left-1/2 z-[90] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl px-4 py-3 text-center text-sm font-semibold shadow-lift ${toast.kind === 'success' ? 'bg-navy text-white' : 'bg-red-600 text-white'}`}>
      {toast.message}
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = (kind: 'success' | 'error', message: string) => {
    setToast({ kind, message });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3500);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { toast, show };
}

/** Image uploader with preview, validation and remove. Calls onChange(url). */
export function ImageUploader({ value, onChange, label = 'Image', bucket = 'site-assets', hint }: {
  value: string; onChange: (url: string) => void; label?: string; bucket?: string; hint?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const url = await uploadImage(file, bucket);
      onChange(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div>
      <span className="label">{label}</span>
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden"
        onChange={e => handleFile(e.target.files?.[0])} aria-label={`Upload ${label}`} />
      {value ? (
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <img src={value} alt={label} className="h-44 w-full object-cover" />
          <div className="flex gap-2 bg-mist px-3 py-2.5">
            <button type="button" className="btn-outline btn-sm" onClick={() => inputRef.current?.click()} disabled={busy}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} Replace
            </button>
            <button type="button" className="btn-danger btn-sm" onClick={() => onChange('')}>
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-mist px-4 py-8 text-center transition hover:border-brand-400 hover:bg-brand-50">
          {busy ? <Loader2 className="h-8 w-8 animate-spin text-brand-500" /> : <ImagePlus className="h-8 w-8 text-brand-500" />}
          <span className="text-sm font-semibold text-navy">{busy ? 'Uploading…' : `Upload ${label.toLowerCase()}`}</span>
          <span className="text-xs text-slate-500">{hint || 'JPG, PNG, WebP or GIF · max 5 MB'}</span>
        </button>
      )}
      {error && <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <span className="label">{label}</span>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
