import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Check, X } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { useAuth } from '../../context/AuthContext';
import { AdminPageHeader, Modal, ConfirmDialog, Toggle, EmptyState, ImageUploader, Field, useToast, Toast } from '../../components/admin/ui';
import { newDbId } from '../../lib/utils';
import type { Testimonial } from '../../types';

const emptyForm = (): Testimonial => ({
  id: '', customer_name: '', customer_position: '', testimonial: '', image_url: '',
  is_approved: false, is_published: false,
});

function stateBadge(t: Testimonial) {
  if (!t.is_approved) return <span className="badge bg-slate-100 text-slate-600 ring-1 ring-slate-200">Pending Approval</span>;
  if (!t.is_published) return <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">Approved · Unpublished</span>;
  return <span className="badge bg-green-50 text-green-700 ring-1 ring-green-200">Live on Website</span>;
}

export default function TestimonialsAdmin() {
  const { data, update, reload, persistToSupabase, deleteFromSupabase } = useCms();
  const { user } = useAuth();
  const { toast, show } = useToast();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<Testimonial | null>(null);
  const [busy, setBusy] = useState(false);

  const testimonials = useMemo(() =>
    [...data.testimonials].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
      .filter(t => [t.customer_name, t.customer_position, t.testimonial].some(v => (v || '').toLowerCase().includes(search.toLowerCase()))),
    [data.testimonials, search]);

  function openCreate() { setEditing(emptyForm()); setModalOpen(true); }
  function openEdit(t: Testimonial) { setEditing({ ...t }); setModalOpen(true); }
  function patch(p: Partial<Testimonial>) { if (editing) setEditing({ ...editing, ...p }); }

  async function save() {
    if (!editing || !editing.customer_name.trim() || !editing.testimonial.trim()) {
      show('error', 'Please enter the customer name and testimonial text.'); return;
    }
    setBusy(true);
    const isNew = !data.testimonials.some(t => t.id === editing.id);
    const record: Testimonial = {
      ...editing, id: editing.id || newDbId(),
      is_published: editing.is_approved ? editing.is_published : false,
      updated_at: new Date().toISOString(),
    };
    await update(draft => ({
      ...draft,
      testimonials: isNew ? [record, ...draft.testimonials] : draft.testimonials.map(t => t.id === record.id ? record : t),
    }), { action: `${isNew ? 'Added' : 'Updated'} testimonial from ${record.customer_name}`, entity_type: 'testimonial', entity_id: record.id, admin_id: user?.id, admin_name: user?.full_name });
    const persistError = await persistToSupabase('testimonials', {
      id: record.id, customer_name: record.customer_name, customer_position: record.customer_position || null,
      testimonial: record.testimonial, image_url: record.image_url || null,
      is_approved: record.is_approved, is_published: record.is_published,
    });
    if (persistError) { setBusy(false); show('error', `Could not save to the database: ${persistError}`); void reload(); return; }
    setBusy(false); setModalOpen(false);
    show('success', 'Testimonial saved.');
  }

  async function setApproval(t: Testimonial, approved: boolean) {
    const next: Testimonial = { ...t, is_approved: approved, is_published: approved ? t.is_published : false };
    await update(draft => ({ ...draft, testimonials: draft.testimonials.map(x => x.id === t.id ? next : x) }),
      { action: `${approved ? 'Approved' : 'Rejected'} testimonial from ${t.customer_name}`, entity_type: 'testimonial', entity_id: t.id, admin_id: user?.id, admin_name: user?.full_name });
    await persistToSupabase('testimonials', { id: t.id, is_approved: approved, is_published: next.is_published });
    show('success', approved ? 'Testimonial approved.' : 'Testimonial rejected and hidden.');
  }

  async function togglePublished(t: Testimonial) {
    if (!t.is_approved) { show('error', 'Approve the testimonial before publishing it.'); return; }
    const next = { ...t, is_published: !t.is_published };
    await update(draft => ({ ...draft, testimonials: draft.testimonials.map(x => x.id === t.id ? next : x) }),
      { action: `${next.is_published ? 'Published' : 'Unpublished'} testimonial from ${t.customer_name}`, entity_type: 'testimonial', entity_id: t.id, admin_id: user?.id, admin_name: user?.full_name });
    await persistToSupabase('testimonials', { id: t.id, is_published: next.is_published });
    show('success', next.is_published ? 'Testimonial is now live on the homepage.' : 'Testimonial hidden from the website.');
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    await update(draft => ({ ...draft, testimonials: draft.testimonials.filter(t => t.id !== deleting.id) }),
      { action: `Deleted testimonial from ${deleting.customer_name}`, entity_type: 'testimonial', entity_id: deleting.id, admin_id: user?.id, admin_name: user?.full_name });
    await deleteFromSupabase('testimonials', deleting.id);
    setBusy(false); setDeleting(null);
    show('success', 'Testimonial deleted.');
  }

  return (
    <>
      <AdminPageHeader title="Testimonials" description="Only approved + published testimonials appear on the website."
        action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Testimonial</button>} />
      <Toast toast={toast} />

      <div className="card mb-5 flex items-center gap-2 px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <input className="w-full bg-transparent text-sm text-navy placeholder:text-slate-400 focus:outline-none" placeholder="Search testimonials…" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search testimonials" />
      </div>

      {testimonials.length === 0 ? (
        <EmptyState title="No testimonials yet" message="Add a testimonial only when a real customer has given one (and permission for their photo, if used). Approved + published testimonials show on the homepage."
          action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Testimonial</button>} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {testimonials.map(t => (
            <article key={t.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {t.image_url
                    ? <img src={t.image_url} alt={t.customer_name} className="h-12 w-12 rounded-full object-cover" />
                    : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">{t.customer_name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>}
                  <span>
                    <span className="block font-bold text-navy">{t.customer_name}</span>
                    {t.customer_position && <span className="block text-xs text-slate-500">{t.customer_position}</span>}
                  </span>
                </div>
                {stateBadge(t)}
              </div>
              <blockquote className="mt-4 flex-1 rounded-xl bg-mist p-4 text-sm leading-relaxed text-slate-700">“{t.testimonial}”</blockquote>
              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-4">
                {!t.is_approved ? (
                  <>
                    <button onClick={() => setApproval(t, true)} className="btn-primary btn-sm"><Check className="h-3.5 w-3.5" /> Approve</button>
                    <button onClick={() => setApproval(t, false)} className="btn-outline btn-sm" disabled>Reject</button>
                  </>
                ) : (
                  <>
                    <button onClick={() => togglePublished(t)} className="btn-outline btn-sm">{t.is_published ? 'Unpublish' : 'Publish'}</button>
                    <button onClick={() => setApproval(t, false)} className="btn-outline btn-sm"><X className="h-3.5 w-3.5" /> Reject</button>
                  </>
                )}
                <span className="ml-auto inline-flex gap-1">
                  <button onClick={() => openEdit(t)} aria-label={`Edit testimonial from ${t.customer_name}`} className="rounded-lg p-2 text-slate-600 hover:bg-brand-50 hover:text-brand-700"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => setDeleting(t)} aria-label={`Delete testimonial from ${t.customer_name}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={editing?.id && data.testimonials.some(t => t.id === editing.id) ? 'Edit Testimonial' : 'Add Testimonial'} onClose={() => setModalOpen(false)}>
        {editing && (
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Customer Name *">
                <input className="input" value={editing.customer_name} onChange={e => patch({ customer_name: e.target.value })} placeholder="Full name" />
              </Field>
              <Field label="Position / Organisation">
                <input className="input" value={editing.customer_position} onChange={e => patch({ customer_position: e.target.value })} placeholder="e.g. Owner, ABC Store" />
              </Field>
            </div>
            <Field label="Testimonial *">
              <textarea className="input min-h-[120px]" value={editing.testimonial} onChange={e => patch({ testimonial: e.target.value })} placeholder="The customer's own words…" />
            </Field>
            <ImageUploader label="Customer Photo (only with permission)" bucket="testimonial-images" value={editing.image_url} onChange={url => patch({ image_url: url })} />
            <div className="space-y-3 rounded-xl bg-mist p-4">
              <Toggle checked={editing.is_approved} onChange={v => patch({ is_approved: v, is_published: v ? editing.is_published : false })} label="Approved" />
              <Toggle checked={editing.is_published} onChange={v => patch({ is_published: v && editing.is_approved })} label="Published (requires Approved)" />
            </div>
            <div className="flex justify-end gap-2.5">
              <button className="btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save Testimonial'}</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleting} title="Delete Testimonial" busy={busy}
        message={`Delete the testimonial from "${deleting?.customer_name}"? This cannot be undone.`}
        onCancel={() => setDeleting(null)} onConfirm={remove} />
    </>
  );
}
