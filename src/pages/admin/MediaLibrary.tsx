import { useEffect, useMemo, useRef, useState } from 'react';
import { Upload, Trash2, Copy, Check, Loader2, ImagePlus, ShieldAlert } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { useAuth } from '../../context/AuthContext';
import { AdminPageHeader, ConfirmDialog, EmptyState, useToast, Toast } from '../../components/admin/ui';
import { createId } from '../../lib/seed';
import { uploadImage, formatDate } from '../../lib/utils';
import { supabase, STORAGE_BUCKETS } from '../../lib/supabase';
import type { MediaItem } from '../../types';

export default function MediaLibrary() {
  const { data, update } = useCms();
  const { user } = useAuth();
  const { toast, show } = useToast();
  const [bucket, setBucket] = useState<string>('site-assets');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<MediaItem | null>(null);
  const [copiedId, setCopiedId] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // Media actually in use across content (to warn before deleting)
  const usedUrls = useMemo(() => {
    const urls = new Set<string>();
    const add = (u?: string) => { if (u) urls.add(u); };
    add(data.settings.logo_url); add(data.settings.hero_image_url); add(data.settings.about_image_url); add(data.settings.favicon_url);
    data.services.forEach(s => add(s.image_url));
    data.projects.forEach(p => add(p.thumbnail_url));
    data.projectImages.forEach(i => add(i.image_url));
    data.testimonials.forEach(t => add(t.image_url));
    (data.teamMembers ?? []).forEach(m => add(m.photo_url));
    data.sections.forEach(s => add(s.image_url));
    return urls;
  }, [data]);

  const [remoteMedia, setRemoteMedia] = useState<MediaItem[]>([]);

  // In Supabase mode, list the bucket's real objects so the library always
  // reflects storage (including images uploaded via other admin screens).
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    (async () => {
      const { data: list, error } = await supabase!.storage.from(bucket).list('', { limit: 100, sortBy: { column: 'created_at', order: 'desc' } });
      if (cancelled || error || !list) return;
      const items: MediaItem[] = list.filter(f => f.id).map(f => {
        const { data: pub } = supabase!.storage.from(bucket).getPublicUrl(f.name);
        return {
          id: `remote-${f.name}`, name: f.name, url: pub.publicUrl, bucket,
          size: (f.metadata?.size as number) ?? 0,
          mime: (f.metadata?.mimetype as string) ?? '',
          created_at: f.created_at,
        };
      });
      setRemoteMedia(items);
    })();
    return () => { cancelled = true; };
  }, [bucket]);

  const media = useMemo(() => {
    const local = data.media.filter(m => m.bucket === bucket);
    const byUrl = new Map<string, MediaItem>();
    [...remoteMedia, ...local].forEach(m => { if (!byUrl.has(m.url)) byUrl.set(m.url, m); });
    return [...byUrl.values()].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  }, [data.media, bucket, remoteMedia]);

  async function handleUpload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const added: MediaItem[] = [];
    try {
      for (const file of Array.from(files)) {
        const url = await uploadImage(file, bucket);
        added.push({ id: createId('media'), name: file.name, url, bucket, size: file.size, mime: file.type, created_at: new Date().toISOString() });
      }
      setRemoteMedia(prev => [...added, ...prev.filter(p => !added.some(a => a.url === p.url))]);
      await update(draft => ({ ...draft, media: [...added, ...draft.media] }),
        { action: `Uploaded ${added.length} image(s) to ${bucket}`, entity_type: 'media', entity_id: bucket, admin_id: user?.id, admin_name: user?.full_name });
      show('success', `${added.length} image(s) uploaded.`);
    } catch (e) {
      show('error', e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function remove(item: MediaItem) {
    setBusy(true);
    if (supabase) {
      // Best-effort storage removal: derive path from public URL
      try {
        const marker = `/${bucket}/`;
        const idx = item.url.indexOf(marker);
        if (idx >= 0) await supabase.storage.from(bucket).remove([decodeURIComponent(item.url.slice(idx + marker.length))]);
      } catch { /* record removal still proceeds */ }
    }
    setRemoteMedia(prev => prev.filter(m => m.url !== item.url));
    await update(draft => ({ ...draft, media: draft.media.filter(m => m.url !== item.url) }),
      { action: `Deleted media "${item.name}"`, entity_type: 'media', entity_id: item.id, admin_id: user?.id, admin_name: user?.full_name });
    setBusy(false); setDeleting(null);
    show('success', 'Media deleted.');
  }

  function copyUrl(item: MediaItem) {
    navigator.clipboard?.writeText(item.url).then(() => {
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(''), 2000);
    }).catch(() => show('error', 'Could not copy the URL.'));
  }

  return (
    <>
      <AdminPageHeader title="Media Library" description="Images stored in Supabase Storage."
        action={<button onClick={() => fileRef.current?.click()} disabled={busy} className="btn-primary">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Upload Images
        </button>} />
      <Toast toast={toast} />
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="hidden" onChange={e => handleUpload(e.target.files)} aria-label="Upload media images" />

      <div className="mb-5 flex flex-wrap items-center gap-2" role="tablist" aria-label="Storage bucket">
        {STORAGE_BUCKETS.map(b => (
          <button key={b} role="tab" aria-selected={bucket === b} onClick={() => setBucket(b)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${bucket === b ? 'bg-navy text-white' : 'border border-slate-300 bg-white text-navy hover:border-brand-400'}`}>
            {b}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-400">JPG, PNG, WebP, GIF · max 5 MB each</span>
      </div>

      {media.length === 0 ? (
        <EmptyState title={`No images in ${bucket} yet`} message="Upload images here, or upload directly from a service, project, testimonial or settings form, they will be stored in Supabase Storage."
          action={<button onClick={() => fileRef.current?.click()} className="btn-primary"><Upload className="h-4 w-4" /> Upload Images</button>} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {media.map(item => {
            const inUse = usedUrls.has(item.url);
            return (
              <article key={item.id} className="card overflow-hidden">
                <img src={item.url} alt={item.name} loading="lazy" className="h-40 w-full object-cover" />
                <div className="p-3.5">
                  <p className="truncate text-sm font-bold text-navy" title={item.name}>{item.name}</p>
                  <p className="text-xs text-slate-400">{formatDate(item.created_at)} · {item.mime.split('/')[1]?.toUpperCase() || 'Image'}{item.size ? ` · ${(item.size / 1024).toFixed(0)} KB` : ''}</p>
                  {inUse && (
                    <p className="mt-2 flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" /> In use on the website
                    </p>
                  )}
                  <div className="mt-3 flex gap-1.5">
                    <button onClick={() => copyUrl(item)} className="btn-outline btn-sm flex-1">
                      {copiedId === item.id ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedId === item.id ? 'Copied' : 'Copy URL'}
                    </button>
                    <button onClick={() => setDeleting(item)} aria-label={`Delete ${item.name}`} className="btn-danger btn-sm"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-400">Replace via the service, project or setting that uses it.</p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog open={!!deleting} title="Delete Media" busy={busy}
        message={deleting && usedUrls.has(deleting.url)
          ? `"${deleting.name}" is currently used by published website content. Deleting it may break that content unless you replace it first. Delete anyway?`
          : `Delete "${deleting?.name}" from storage? This cannot be undone.`}
        confirmLabel="Delete Image" onCancel={() => setDeleting(null)} onConfirm={() => deleting && remove(deleting)} />

      <div className="card mt-6 flex items-start gap-3 p-5">
        <ImagePlus className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
        <p className="text-sm leading-relaxed text-slate-600">
          Uploads are restricted to administrators. Visitors only see images used by published content.
        </p>
      </div>
    </>
  );
}
