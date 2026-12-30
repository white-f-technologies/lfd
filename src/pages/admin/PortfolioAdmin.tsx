import { useMemo, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, Search, ArrowUp, ArrowDown, ExternalLink, ImagePlus, Loader2, X } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { useAuth } from '../../context/AuthContext';
import { AdminPageHeader, Modal, ConfirmDialog, Toggle, StatusBadge, EmptyState, ImageUploader, Field, useToast, Toast } from '../../components/admin/ui';
import { slugify } from '../../lib/seed';
import { uploadImage, newDbId } from '../../lib/utils';
import { PROJECT_CATEGORIES } from '../../types';
import type { PortfolioProject, PortfolioImage } from '../../types';

const CATEGORY_OPTIONS = PROJECT_CATEGORIES.filter(c => c !== 'All Projects');

const emptyForm = (): PortfolioProject => ({
  id: '', title: '', slug: '', description: '', detailed_description: '', problem: '', features: '',
  category: 'Web Development', live_url: '', logo_url: '', thumbnail_url: '', technologies: '',
  is_featured: false, is_published: true, display_order: 1,
});

export default function PortfolioAdmin() {
  const { data, update, reload, persistToSupabase, deleteFromSupabase } = useCms();
  const { user } = useAuth();
  const { toast, show } = useToast();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Projects');
  const [editing, setEditing] = useState<PortfolioProject | null>(null);
  const [gallery, setGallery] = useState<PortfolioImage[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<PortfolioProject | null>(null);
  const [busy, setBusy] = useState(false);
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const projects = useMemo(() =>
    [...data.projects].sort((a, b) => a.display_order - b.display_order).filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase());
      const matchesCat = categoryFilter === 'All Projects' || p.category === categoryFilter;
      return matchesSearch && matchesCat;
    }), [data.projects, search, categoryFilter]);

  function openCreate() {
    setEditing({ ...emptyForm(), display_order: data.projects.length + 1 });
    setGallery([]);
    setSlugTouched(false);
    setModalOpen(true);
  }
  function openEdit(p: PortfolioProject) {
    setEditing({ ...p });
    setGallery(data.projectImages.filter(i => i.project_id === p.id).sort((a, b) => a.display_order - b.display_order));
    setSlugTouched(true);
    setModalOpen(true);
  }
  const featureLines = editing?.features ? editing.features.split('\n') : [''];
  const setFeatureLines = (lines: string[]) => patch({ features: lines.join('\n') });

  function patch(p: Partial<PortfolioProject>) {
    if (!editing) return;
    const next = { ...editing, ...p };
    if (p.title !== undefined && !slugTouched) next.slug = slugify(p.title);
    setEditing(next);
  }

  async function addGalleryFiles(files: FileList | null) {
    if (!files?.length) return;
    setGalleryBusy(true);
    try {
      for (const file of Array.from(files)) {
        const url = await uploadImage(file, 'portfolio-images');
        setGallery(g => [...g, { id: newDbId(), project_id: editing?.id || 'new', image_url: url, alt_text: editing?.title || 'Project screenshot', display_order: g.length + 1 }]);
      }
    } catch (e) {
      show('error', e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setGalleryBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function save() {
    if (!editing || !editing.title.trim()) { show('error', 'Please enter a project title.'); return; }
    setBusy(true);
    const isNew = !data.projects.some(p => p.id === editing.id);
    const record: PortfolioProject = {
      ...editing, id: editing.id || newDbId(),
      slug: editing.slug.trim() || slugify(editing.title),
      updated_at: new Date().toISOString(),
    };
    const images: PortfolioImage[] = gallery.map((g, i) => ({ ...g, project_id: record.id, display_order: i + 1 }));
    await update(draft => ({
      ...draft,
      projects: isNew ? [...draft.projects, record] : draft.projects.map(p => p.id === record.id ? record : p),
      projectImages: [...draft.projectImages.filter(i => i.project_id !== record.id), ...images],
    }), { action: `${isNew ? 'Created' : 'Updated'} project "${record.title}"`, entity_type: 'portfolio_project', entity_id: record.id, admin_id: user?.id, admin_name: user?.full_name });
    const persistError = await persistToSupabase('portfolio_projects', {
      id: record.id, title: record.title, slug: record.slug, description: record.description,
      detailed_description: record.detailed_description, problem: record.problem || null, features: record.features || null,
      category: record.category, live_url: record.live_url || null, logo_url: record.logo_url || null, thumbnail_url: record.thumbnail_url || null,
      technologies: record.technologies || null, is_featured: record.is_featured, is_published: record.is_published,
      display_order: record.display_order,
    });
    if (persistError) { setBusy(false); show('error', `Could not save to the database: ${persistError}`); void reload(); return; }
    // Sync gallery: delete removed, upsert current
    const existingIds = new Set(data.projectImages.filter(i => i.project_id === record.id).map(i => i.id));
    for (const img of images) {
      await persistToSupabase('portfolio_images', { id: img.id, project_id: record.id, image_url: img.image_url, alt_text: img.alt_text, display_order: img.display_order });
      existingIds.delete(img.id);
    }
    for (const removedId of existingIds) await deleteFromSupabase('portfolio_images', removedId);
    setBusy(false); setModalOpen(false);
    show('success', `Project "${record.title}" saved${record.is_published ? ' and published' : ''}.`);
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    await update(draft => ({
      ...draft,
      projects: draft.projects.filter(p => p.id !== deleting.id),
      projectImages: draft.projectImages.filter(i => i.project_id !== deleting.id),
    }), { action: `Deleted project "${deleting.title}"`, entity_type: 'portfolio_project', entity_id: deleting.id, admin_id: user?.id, admin_name: user?.full_name });
    await deleteFromSupabase('portfolio_projects', deleting.id);
    setBusy(false); setDeleting(null);
    show('success', 'Project deleted.');
  }

  async function move(project: PortfolioProject, dir: -1 | 1) {
    const ordered = [...data.projects].sort((a, b) => a.display_order - b.display_order);
    const idx = ordered.findIndex(p => p.id === project.id);
    const other = ordered[idx + dir];
    if (!other) return;
    await update(draft => ({
      ...draft,
      projects: draft.projects.map(p => p.id === project.id ? { ...p, display_order: other.display_order } : p.id === other.id ? { ...p, display_order: project.display_order } : p),
    }));
    await persistToSupabase('portfolio_projects', { id: project.id, display_order: other.display_order });
    await persistToSupabase('portfolio_projects', { id: other.id, display_order: project.display_order });
    show('success', 'Project order updated.');
  }

  async function togglePublished(project: PortfolioProject) {
    const next = { ...project, is_published: !project.is_published };
    await update(draft => ({ ...draft, projects: draft.projects.map(p => p.id === project.id ? next : p) }),
      { action: `${next.is_published ? 'Published' : 'Unpublished'} project "${project.title}"`, entity_type: 'portfolio_project', entity_id: project.id, admin_id: user?.id, admin_name: user?.full_name });
    await persistToSupabase('portfolio_projects', { id: project.id, is_published: next.is_published });
    show('success', next.is_published ? 'Project is now live in the portfolio.' : 'Project hidden from the portfolio.');
  }

  return (
    <>
      <AdminPageHeader title="Portfolio" description="Manage projects, screenshots and categories."
        action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Project</button>} />
      <Toast toast={toast} />

      <div className="mb-5 flex flex-wrap gap-3">
        <div className="card flex min-w-[220px] flex-1 items-center gap-2 px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input className="w-full bg-transparent text-sm text-navy placeholder:text-slate-400 focus:outline-none" placeholder="Search projects…" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search projects" />
        </div>
        <select className="input w-auto" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} aria-label="Filter by category">
          {PROJECT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {projects.length === 0 ? (
        <EmptyState title="No projects found" message={search || categoryFilter !== 'All Projects' ? 'Try a different search or category.' : 'Add a project to showcase it in the portfolio.'}
          action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Project</button>} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map(project => (
            <article key={project.id} className="card flex flex-col overflow-hidden">
              {project.logo_url || project.thumbnail_url
                ? <div className="flex h-44 items-center justify-center bg-brand-50 p-4">
                    <img src={project.logo_url || project.thumbnail_url} alt={`${project.title} logo`} className="max-h-full w-auto max-w-full object-contain" />
                  </div>
                : <div className="flex h-44 items-center justify-center bg-brand-50 text-center"><span className="px-4 text-xs font-semibold uppercase tracking-wide text-brand-600">{project.title}, no logo or screenshot yet</span></div>}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge bg-brand-50 text-brand-700">{project.category}</span>
                  <StatusBadge published={project.is_published} />
                  {project.is_featured && <span className="badge bg-accent-50 text-accent-700 ring-1 ring-accent-200">Featured</span>}
                </div>
                <h3 className="mt-3 font-extrabold text-navy">{project.title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-2">{project.description}</p>
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-4">
                  <button onClick={() => togglePublished(project)} className="btn-outline btn-sm">{project.is_published ? 'Unpublish' : 'Publish'}</button>
                  <button onClick={() => openEdit(project)} className="btn-primary btn-sm"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  {project.live_url && <a href={project.live_url} target="_blank" rel="noopener noreferrer" aria-label={`Open live ${project.title}`} className="rounded-lg p-2 text-slate-500 hover:bg-brand-50 hover:text-brand-600"><ExternalLink className="h-4 w-4" /></a>}
                  <span className="ml-auto inline-flex items-center gap-0.5">
                    <button onClick={() => move(project, -1)} aria-label={`Move ${project.title} up`} className="rounded p-1.5 text-slate-500 hover:bg-mist hover:text-brand-600"><ArrowUp className="h-4 w-4" /></button>
                    <button onClick={() => move(project, 1)} aria-label={`Move ${project.title} down`} className="rounded p-1.5 text-slate-500 hover:bg-mist hover:text-brand-600"><ArrowDown className="h-4 w-4" /></button>
                    <button onClick={() => setDeleting(project)} aria-label={`Delete ${project.title}`} className="rounded p-1.5 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={editing?.id && data.projects.some(p => p.id === editing.id) ? 'Edit Project' : 'Add Project'} onClose={() => setModalOpen(false)} wide>
        {editing && (
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Project Title *">
                <input className="input" value={editing.title} onChange={e => patch({ title: e.target.value })} placeholder="e.g. SmartPOS" />
              </Field>
              <Field label="URL Slug" hint="Auto-filled from the title.">
                <input className="input" value={editing.slug} onChange={e => { setSlugTouched(true); patch({ slug: e.target.value }); }} />
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Category">
                <select className="input" value={editing.category} onChange={e => patch({ category: e.target.value })}>
                  {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  {!CATEGORY_OPTIONS.includes(editing.category as any) && <option value={editing.category}>{editing.category}</option>}
                </select>
              </Field>
              <Field label="Display Order">
                <input type="number" min={1} className="input" value={editing.display_order} onChange={e => patch({ display_order: Number(e.target.value) || 1 })} />
              </Field>
            </div>
            <Field label="Short Description *">
              <textarea className="input min-h-[75px]" value={editing.description} onChange={e => patch({ description: e.target.value })} placeholder="One or two honest sentences about this project." />
            </Field>
            <Field label="Detailed Description / Overview">
              <textarea className="input min-h-[110px]" value={editing.detailed_description} onChange={e => patch({ detailed_description: e.target.value })} placeholder="Full overview shown on the project detail page." />
            </Field>
            <Field label="Problem the Project Addresses (optional)">
              <textarea className="input min-h-[80px]" value={editing.problem} onChange={e => patch({ problem: e.target.value })} placeholder="Only include verified information about this project." />
            </Field>
            <div>
              <span className="label">Main Features</span>
              <p className="mb-2 text-xs text-slate-400">One row per feature shown on the project page. Only list features that genuinely exist in the project.</p>
              <div className="space-y-2">
                {featureLines.map((line, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input className="input flex-1" value={line} placeholder={`Feature ${i + 1}`}
                      onChange={e => { const next = [...featureLines]; next[i] = e.target.value; setFeatureLines(next); }} />
                    <button type="button" aria-label={`Remove feature ${i + 1}`}
                      onClick={() => setFeatureLines(featureLines.filter((_, j) => j !== i))}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-30" disabled={featureLines.length === 1}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => setFeatureLines([...featureLines, ''])}
                className="btn-outline btn-sm mt-2.5"><Plus className="h-3.5 w-3.5" /> Add Feature</button>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Live Project URL">
                <input className="input" value={editing.live_url} onChange={e => patch({ live_url: e.target.value })} placeholder="https://…" />
              </Field>
              <Field label="Technologies Used (verified only, comma-separated)" hint="Leave blank unless verified.">
                <input className="input" value={editing.technologies} onChange={e => patch({ technologies: e.target.value })} placeholder="e.g. React, PostgreSQL" />
              </Field>
            </div>

            <ImageUploader label="Project Logo" bucket="portfolio-images" value={editing.logo_url} onChange={url => patch({ logo_url: url })}
              hint="Custom logo shown on portfolio cards and the project page · transparent PNG/SVG-style artwork without SVG scripts · max 5 MB" />
            <ImageUploader label="Main Thumbnail / Screenshot" bucket="portfolio-images" value={editing.thumbnail_url} onChange={url => patch({ thumbnail_url: url })}
              hint="Actual project screenshot recommended · max 5 MB" />

            <div>
              <span className="label">Project Gallery (multiple screenshots)</span>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="hidden" onChange={e => addGalleryFiles(e.target.files)} aria-label="Upload gallery images" />
              {gallery.length > 0 && (
                <div className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {gallery.map(img => (
                    <div key={img.id} className="group relative overflow-hidden rounded-lg border border-slate-200">
                      <img src={img.image_url} alt={img.alt_text || 'Project screenshot'} className="h-24 w-full object-cover" />
                      <button type="button" aria-label="Remove gallery image" onClick={() => setGallery(g => g.filter(x => x.id !== img.id))}
                        className="absolute right-1 top-1 rounded-full bg-navy/80 p-1 text-white opacity-0 transition group-hover:opacity-100">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <button type="button" onClick={() => fileRef.current?.click()} disabled={galleryBusy}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-mist px-4 py-5 text-sm font-semibold text-navy transition hover:border-brand-400 hover:bg-brand-50">
                {galleryBusy ? <Loader2 className="h-5 w-5 animate-spin text-brand-500" /> : <ImagePlus className="h-5 w-5 text-brand-500" />}
                {galleryBusy ? 'Uploading…' : 'Upload Gallery Screenshots'}
              </button>
            </div>

            <div className="flex flex-wrap gap-6 rounded-xl bg-mist p-4">
              <Toggle checked={editing.is_published} onChange={v => patch({ is_published: v })} label="Published" />
              <Toggle checked={editing.is_featured} onChange={v => patch({ is_featured: v })} label="Featured on Homepage" />
            </div>
            <div className="flex justify-end gap-2.5 pt-1">
              <button className="btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save Project'}</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleting} title="Delete Project" busy={busy}
        message={`Delete "${deleting?.title}" and its gallery? It will be removed from the public portfolio immediately. This cannot be undone.`}
        onCancel={() => setDeleting(null)} onConfirm={remove} />
    </>
  );
}
