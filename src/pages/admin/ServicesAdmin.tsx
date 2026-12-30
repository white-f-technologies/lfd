import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search, ArrowUp, ArrowDown, ExternalLink } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { useAuth } from '../../context/AuthContext';
import { AdminPageHeader, Modal, ConfirmDialog, Toggle, StatusBadge, EmptyState, ImageUploader, Field, useToast, Toast } from '../../components/admin/ui';
import { slugify } from '../../lib/seed';
import { newDbId } from '../../lib/utils';
import { SERVICE_ICONS } from '../../components/public/cards';
import { SERVICE_ICON_OPTIONS } from '../../types';
import type { Service } from '../../types';

const emptyForm = (): Service => ({
  id: '', title: '', slug: '', description: '', detailed_description: '', image_url: '',
  icon: 'Briefcase', display_order: 1, is_published: true, is_featured: false,
});

export default function ServicesAdmin() {
  const { data, update, reload, persistToSupabase, deleteFromSupabase } = useCms();
  const { user } = useAuth();
  const { toast, show } = useToast();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Service | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<Service | null>(null);
  const [busy, setBusy] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const services = useMemo(() =>
    [...data.services].sort((a, b) => a.display_order - b.display_order)
      .filter(s => s.title.toLowerCase().includes(search.toLowerCase()) || s.description.toLowerCase().includes(search.toLowerCase())),
    [data.services, search]);

  function openCreate() {
    setEditing({ ...emptyForm(), display_order: data.services.length + 1 });
    setSlugTouched(false);
    setModalOpen(true);
  }
  function openEdit(svc: Service) {
    setEditing({ ...svc });
    setSlugTouched(true);
    setModalOpen(true);
  }
  function patch(p: Partial<Service>) {
    if (!editing) return;
    const next = { ...editing, ...p };
    if (p.title !== undefined && !slugTouched) next.slug = slugify(p.title);
    setEditing(next);
  }

  async function save() {
    if (!editing || !editing.title.trim()) { show('error', 'Please enter a service title.'); return; }
    if (!editing.image_url) { show('error', 'Every service must have a custom image. Please upload one.'); return; }
    setBusy(true);
    const isNew = !data.services.some(s => s.id === editing.id);
    const record: Service = {
      ...editing, id: editing.id || newDbId(),
      slug: editing.slug.trim() || slugify(editing.title),
      updated_at: new Date().toISOString(),
    };
    await update(draft => ({
      ...draft,
      services: isNew ? [...draft.services, record] : draft.services.map(s => s.id === record.id ? record : s),
    }), { action: `${isNew ? 'Created' : 'Updated'} service "${record.title}"`, entity_type: 'service', entity_id: record.id, admin_id: user?.id, admin_name: user?.full_name });
    const persistError = await persistToSupabase('services', {
      id: record.id, title: record.title, slug: record.slug, description: record.description,
      detailed_description: record.detailed_description, image_url: record.image_url || null, icon: record.icon,
      display_order: record.display_order, is_published: record.is_published,
    });
    if (persistError) { setBusy(false); show('error', `Could not save to the database: ${persistError}`); void reload(); return; }
    setBusy(false); setModalOpen(false);
    show('success', `Service "${record.title}" saved${record.is_published ? ' and published' : ''}.`);
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    await update(draft => ({ ...draft, services: draft.services.filter(s => s.id !== deleting.id) }),
      { action: `Deleted service "${deleting.title}"`, entity_type: 'service', entity_id: deleting.id, admin_id: user?.id, admin_name: user?.full_name });
    await deleteFromSupabase('services', deleting.id);
    setBusy(false); setDeleting(null);
    show('success', 'Service deleted.');
  }

  async function move(svc: Service, dir: -1 | 1) {
    const ordered = [...data.services].sort((a, b) => a.display_order - b.display_order);
    const idx = ordered.findIndex(s => s.id === svc.id);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= ordered.length) return;
    const other = ordered[swapIdx];
    const reordered = ordered.map((s) => {
      if (s.id === svc.id) return { ...s, display_order: other.display_order };
      if (s.id === other.id) return { ...s, display_order: svc.display_order };
      return s;
    });
    await update(draft => ({ ...draft, services: draft.services.map(s => reordered.find(r => r.id === s.id) ?? s) }));
    await persistToSupabase('services', { id: svc.id, display_order: other.display_order });
    await persistToSupabase('services', { id: other.id, display_order: svc.display_order });
    show('success', 'Service order updated.');
  }

  async function togglePublished(svc: Service) {
    const next = { ...svc, is_published: !svc.is_published };
    await update(draft => ({ ...draft, services: draft.services.map(s => s.id === svc.id ? next : s) }),
      { action: `${next.is_published ? 'Published' : 'Unpublished'} service "${svc.title}"`, entity_type: 'service', entity_id: svc.id, admin_id: user?.id, admin_name: user?.full_name });
    await persistToSupabase('services', { id: svc.id, is_published: next.is_published });
    show('success', next.is_published ? 'Service is now live on the website.' : 'Service hidden from the website.');
  }

  return (
    <>
      <AdminPageHeader title="Services" description="Add, edit, reorder and publish services."
        action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Service</button>} />
      <Toast toast={toast} />

      <div className="card mb-5 flex items-center gap-2 px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <input className="w-full bg-transparent text-sm text-navy placeholder:text-slate-400 focus:outline-none" placeholder="Search services…" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search services" />
      </div>

      {services.length === 0 ? (
        <EmptyState title="No services found" message={search ? 'Try a different search term.' : 'Add your first service to display it on the website.'}
          action={!search ? <button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Service</button> : undefined} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-slate-100 bg-mist"><tr>
              <th className="th">Service</th><th className="th">Status</th><th className="th">Featured</th><th className="th">Order</th><th className="th text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {services.map(svc => {
                const Icon = SERVICE_ICONS[svc.icon] ?? SERVICE_ICONS.Briefcase;
                return (
                  <tr key={svc.id} className="hover:bg-mist/60">
                    <td className="td">
                      <div className="flex items-center gap-3">
                        {svc.image_url
                          ? <img src={svc.image_url} alt="" className="h-10 w-14 rounded-lg object-cover" />
                          : <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Icon className="h-5 w-5" /></span>}
                        <span>
                          <span className="block font-bold">{svc.title}</span>
                          <span className="block max-w-[320px] truncate text-xs text-slate-500">{svc.description}</span>
                        </span>
                      </div>
                    </td>
                    <td className="td"><StatusBadge published={svc.is_published} /></td>
                    <td className="td">{svc.is_featured ? <span className="badge bg-accent-50 text-accent-700 ring-1 ring-accent-200">Featured</span> : <span className="text-slate-400">-</span>}</td>
                    <td className="td">
                      <span className="inline-flex items-center gap-1">
                        <button onClick={() => move(svc, -1)} aria-label={`Move ${svc.title} up`} className="rounded p-1 text-slate-500 hover:bg-white hover:text-brand-600"><ArrowUp className="h-4 w-4" /></button>
                        <span className="w-6 text-center font-semibold">{svc.display_order}</span>
                        <button onClick={() => move(svc, 1)} aria-label={`Move ${svc.title} down`} className="rounded p-1 text-slate-500 hover:bg-white hover:text-brand-600"><ArrowDown className="h-4 w-4" /></button>
                      </span>
                    </td>
                    <td className="td">
                      <div className="flex items-center justify-end gap-1.5">
                        <button onClick={() => togglePublished(svc)} className="btn-outline btn-sm">{svc.is_published ? 'Unpublish' : 'Publish'}</button>
                        {svc.is_published && <a href={`/services/${svc.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${svc.title} live`} className="rounded-lg p-2 text-slate-500 hover:bg-brand-50 hover:text-brand-600"><ExternalLink className="h-4 w-4" /></a>}
                        <button onClick={() => openEdit(svc)} aria-label={`Edit ${svc.title}`} className="rounded-lg p-2 text-slate-600 hover:bg-brand-50 hover:text-brand-700"><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => setDeleting(svc)} aria-label={`Delete ${svc.title}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={editing?.id && data.services.some(s => s.id === editing.id) ? 'Edit Service' : 'Add Service'} onClose={() => setModalOpen(false)} wide>
        {editing && (
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Service Title *">
                <input className="input" value={editing.title} onChange={e => patch({ title: e.target.value })} placeholder="e.g. Website Design" />
              </Field>
              <Field label="URL Slug" hint="Used in the web address. Auto-filled from the title.">
                <input className="input" value={editing.slug} onChange={e => { setSlugTouched(true); patch({ slug: e.target.value }); }} placeholder="website-design" />
              </Field>
            </div>
            <Field label="Short Description *">
              <textarea className="input min-h-[80px]" value={editing.description} onChange={e => patch({ description: e.target.value })} placeholder="One or two sentences shown on cards and listings." />
            </Field>
            <Field label="Detailed Description">
              <textarea className="input min-h-[130px]" value={editing.detailed_description} onChange={e => patch({ detailed_description: e.target.value })} placeholder="Full details shown on the service page. Blank lines create new paragraphs." />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Icon">
                <select className="input" value={editing.icon} onChange={e => patch({ icon: e.target.value })}>
                  {SERVICE_ICON_OPTIONS.map(name => <option key={name} value={name}>{name}</option>)}
                </select>
              </Field>
              <Field label="Display Order">
                <input type="number" min={1} className="input" value={editing.display_order} onChange={e => patch({ display_order: Number(e.target.value) || 1 })} />
              </Field>
            </div>
            <ImageUploader label="Service Image *" bucket="service-images" value={editing.image_url} onChange={url => patch({ image_url: url })}
              hint="Required for every service · JPG, PNG, WebP or GIF · max 5 MB" />
            <div className="flex flex-wrap gap-6 rounded-xl bg-mist p-4">
              <Toggle checked={editing.is_published} onChange={v => patch({ is_published: v })} label="Published" />
              <Toggle checked={editing.is_featured} onChange={v => patch({ is_featured: v })} label="Featured on Homepage" />
            </div>
            <div className="flex justify-end gap-2.5 pt-1">
              <button className="btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save Service'}</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleting} title="Delete Service" busy={busy}
        message={`Delete "${deleting?.title}"? It will be removed from the website immediately. This cannot be undone.`}
        onCancel={() => setDeleting(null)} onConfirm={remove} />
    </>
  );
}
