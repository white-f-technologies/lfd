import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { useAuth } from '../../context/AuthContext';
import { AdminPageHeader, Modal, ConfirmDialog, Toggle, StatusBadge, EmptyState, ImageUploader, Field, useToast, Toast } from '../../components/admin/ui';
import { newDbId } from '../../lib/utils';
import type { HeroSlide } from '../../types';

const emptyForm = (): HeroSlide => ({
  id: '', title: '', subtitle: '', description: '', image_url: '',
  primary_text: 'Explore Our Services', primary_link: '/services',
  secondary_text: 'Get in Touch', secondary_link: '/contact',
  display_order: 1, is_published: true,
});

export default function HeroSlidesAdmin() {
  const { data, update, reload, persistToSupabase, deleteFromSupabase } = useCms();
  const { user } = useAuth();
  const { toast, show } = useToast();
  const [editing, setEditing] = useState<HeroSlide | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<HeroSlide | null>(null);
  const [busy, setBusy] = useState(false);

  const slides = useMemo(() =>
    [...(data.heroSlides ?? [])].sort((a, b) => a.display_order - b.display_order),
    [data.heroSlides]);

  const openCreate = () => { setEditing({ ...emptyForm(), display_order: slides.length + 1 }); setModalOpen(true); };
  const openEdit = (s: HeroSlide) => { setEditing({ ...s }); setModalOpen(true); };
  const patch = (p: Partial<HeroSlide>) => { if (editing) setEditing({ ...editing, ...p }); };

  async function save() {
    if (!editing || !editing.title.trim()) { show('error', 'Please enter a slide heading.'); return; }
    if (!editing.image_url) { show('error', 'Please upload a slide image.'); return; }
    setBusy(true);
    const isNew = !slides.some(s => s.id === editing.id);
    const record: HeroSlide = { ...editing, id: editing.id || newDbId(), updated_at: new Date().toISOString() };
    await update(draft => ({
      ...draft,
      heroSlides: isNew ? [...(draft.heroSlides ?? []), record] : (draft.heroSlides ?? []).map(s => s.id === record.id ? record : s),
    }), { action: `${isNew ? 'Created' : 'Updated'} hero slide "${record.title}"`, entity_type: 'hero_slide', entity_id: record.id, admin_id: user?.id, admin_name: user?.full_name });
    const persistError = await persistToSupabase('hero_slides', {
      id: record.id, title: record.title, subtitle: record.subtitle, description: record.description,
      image_url: record.image_url, primary_text: record.primary_text, primary_link: record.primary_link,
      secondary_text: record.secondary_text, secondary_link: record.secondary_link,
      display_order: record.display_order, is_published: record.is_published,
    });
    if (persistError) { setBusy(false); show('error', `Could not save to the database: ${persistError}`); void reload(); return; }
    setBusy(false); setModalOpen(false);
    show('success', 'Hero slide saved.');
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    await update(draft => ({ ...draft, heroSlides: (draft.heroSlides ?? []).filter(s => s.id !== deleting.id) }),
      { action: `Deleted hero slide "${deleting.title}"`, entity_type: 'hero_slide', entity_id: deleting.id, admin_id: user?.id, admin_name: user?.full_name });
    await deleteFromSupabase('hero_slides', deleting.id);
    setBusy(false); setDeleting(null);
    show('success', 'Slide deleted.');
  }

  async function move(slide: HeroSlide, dir: -1 | 1) {
    const other = slides[slides.findIndex(s => s.id === slide.id) + dir];
    if (!other) return;
    await update(draft => ({
      ...draft,
      heroSlides: (draft.heroSlides ?? []).map(s =>
        s.id === slide.id ? { ...s, display_order: other.display_order }
        : s.id === other.id ? { ...s, display_order: slide.display_order } : s),
    }));
    await persistToSupabase('hero_slides', { id: slide.id, display_order: other.display_order });
    await persistToSupabase('hero_slides', { id: other.id, display_order: slide.display_order });
    show('success', 'Slide order updated.');
  }

  async function togglePublished(slide: HeroSlide) {
    const next = { ...slide, is_published: !slide.is_published };
    await update(draft => ({ ...draft, heroSlides: (draft.heroSlides ?? []).map(s => s.id === slide.id ? next : s) }),
      { action: `${next.is_published ? 'Published' : 'Unpublished'} hero slide "${slide.title}"`, entity_type: 'hero_slide', entity_id: slide.id, admin_id: user?.id, admin_name: user?.full_name });
    await persistToSupabase('hero_slides', { id: slide.id, is_published: next.is_published });
    show('success', next.is_published ? 'Slide is live in the hero slider.' : 'Slide hidden from the slider.');
  }

  return (
    <>
      <AdminPageHeader title="Hero Slider" description="Slides shown at the top of the homepage. First published slide appears first."
        action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Slide</button>} />
      <Toast toast={toast} />

      {slides.length === 0 ? (
        <EmptyState title="No hero slides" message="Add slides to show a rotating hero on the homepage. With none published, the site uses the Homepage hero section instead."
          action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Slide</button>} />
      ) : (
        <div className="space-y-4">
          {slides.map(slide => (
            <article key={slide.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              {slide.image_url
                ? <img src={slide.image_url} alt={slide.title} className="h-36 w-full shrink-0 rounded-xl object-cover sm:h-28 sm:w-48" />
                : <div className="flex h-36 w-full shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xs font-semibold text-brand-600 sm:h-28 sm:w-48">No image</div>}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge published={slide.is_published} />
                  {slide.subtitle && <span className="badge bg-mist text-slate-600 ring-1 ring-slate-200">{slide.subtitle}</span>}
                  <span className="text-xs text-slate-400">Order {slide.display_order}</span>
                </div>
                <h3 className="mt-2 font-extrabold text-navy">{slide.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">{slide.description}</p>
                <p className="mt-1 text-xs text-slate-400">
                  Buttons: {slide.primary_text || '—'} → {slide.primary_link || '—'}
                  {slide.secondary_text ? ` · ${slide.secondary_text} → ${slide.secondary_link}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button onClick={() => togglePublished(slide)} className="btn-outline btn-sm">{slide.is_published ? 'Unpublish' : 'Publish'}</button>
                <span className="inline-flex items-center">
                  <button onClick={() => move(slide, -1)} aria-label="Move slide up" className="rounded p-1.5 text-slate-500 hover:bg-mist hover:text-brand-600"><ArrowUp className="h-4 w-4" /></button>
                  <button onClick={() => move(slide, 1)} aria-label="Move slide down" className="rounded p-1.5 text-slate-500 hover:bg-mist hover:text-brand-600"><ArrowDown className="h-4 w-4" /></button>
                </span>
                <button onClick={() => openEdit(slide)} aria-label={`Edit slide ${slide.title}`} className="rounded-lg p-2 text-slate-600 hover:bg-brand-50 hover:text-brand-700"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => setDeleting(slide)} aria-label={`Delete slide ${slide.title}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={editing?.id && slides.some(s => s.id === editing.id) ? 'Edit Slide' : 'Add Slide'} onClose={() => setModalOpen(false)} wide>
        {editing && (
          <div className="space-y-5">
            <Field label="Heading *">
              <input className="input" value={editing.title} onChange={e => patch({ title: e.target.value })} placeholder="Slide heading" />
            </Field>
            <Field label="Badge / Subtitle">
              <input className="input" value={editing.subtitle} onChange={e => patch({ subtitle: e.target.value })} placeholder="e.g. Kasese Municipality, Uganda" />
            </Field>
            <Field label="Description">
              <textarea className="input min-h-[80px]" value={editing.description} onChange={e => patch({ description: e.target.value })} placeholder="Supporting text shown under the heading." />
            </Field>
            <ImageUploader label="Slide Image *" bucket="site-assets" value={editing.image_url} onChange={url => patch({ image_url: url })}
              hint="Wide image recommended (16:9) · max 5 MB" />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Primary Button Text">
                <input className="input" value={editing.primary_text} onChange={e => patch({ primary_text: e.target.value })} />
              </Field>
              <Field label="Primary Button Link">
                <input className="input" value={editing.primary_link} onChange={e => patch({ primary_link: e.target.value })} placeholder="/services" />
              </Field>
              <Field label="Secondary Button Text">
                <input className="input" value={editing.secondary_text} onChange={e => patch({ secondary_text: e.target.value })} placeholder="Leave blank to hide" />
              </Field>
              <Field label="Secondary Button Link">
                <input className="input" value={editing.secondary_link} onChange={e => patch({ secondary_link: e.target.value })} placeholder="/contact" />
              </Field>
              <Field label="Display Order">
                <input type="number" min={1} className="input" value={editing.display_order} onChange={e => patch({ display_order: Number(e.target.value) || 1 })} />
              </Field>
            </div>
            <div className="rounded-xl bg-mist p-4">
              <Toggle checked={editing.is_published} onChange={v => patch({ is_published: v })} label="Published" />
            </div>
            <div className="flex justify-end gap-2.5 pt-1">
              <button className="btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save Slide'}</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleting} title="Delete Slide" busy={busy}
        message={`Delete this hero slide? It will stop showing on the homepage immediately.`}
        onCancel={() => setDeleting(null)} onConfirm={remove} />
    </>
  );
}
