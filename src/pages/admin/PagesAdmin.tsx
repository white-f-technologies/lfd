import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Eye, EyeOff, Save } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { useAuth } from '../../context/AuthContext';
import { AdminPageHeader, Toggle, useToast, Toast, Field } from '../../components/admin/ui';
import type { PageRecord, PageSection } from '../../types';

const PAGE_LABELS: Record<string, string> = {
  home: 'Homepage', about: 'About Us', services: 'Services', portfolio: 'Portfolio', contact: 'Contact',
};

export default function PagesAdmin() {
  const { data, update, reload, persistToSupabase } = useCms();
  const { user } = useAuth();
  const { toast, show } = useToast();
  const [selectedSlug, setSelectedSlug] = useState('home');
  const [draftPage, setDraftPage] = useState<PageRecord | null>(null);
  const [draftSections, setDraftSections] = useState<PageSection[]>([]);
  const [saving, setSaving] = useState(false);

  const page = data.pages.find(p => p.slug === selectedSlug) ?? data.pages[0];
  const activePage = draftPage && draftPage.slug === selectedSlug ? draftPage : page;
  const sections = data.sections.filter(s => s.page_id === page?.id).sort((a, b) => a.display_order - b.display_order);
  const activeSections = draftSections.length && draftSections[0]?.page_id === page?.id ? draftSections : sections;

  function selectPage(slug: string) {
    setSelectedSlug(slug);
    setDraftPage(null);
    setDraftSections([]);
  }

  function editPage(patch: Partial<PageRecord>) {
    if (!page) return;
    setDraftPage({ ...(activePage ?? page), ...patch });
  }

  function editSection(id: string, patch: Partial<PageSection>) {
    const base = activeSections.map(s => s.id === id ? { ...s, ...patch } : s);
    setDraftSections(base);
  }

  async function save() {
    if (!page) return;
    setSaving(true);
    const updatedPage = activePage ?? page;
    const updatedSections = activeSections;
    await update(draft => ({
      ...draft,
      pages: draft.pages.map(p => p.id === page.id ? { ...updatedPage, updated_at: new Date().toISOString() } : p),
      sections: draft.sections.map(s => {
        const u = updatedSections.find(x => x.id === s.id);
        return u ? { ...u, updated_at: new Date().toISOString() } : s;
      }),
    }), { action: `Updated page "${updatedPage.title}"`, entity_type: 'page', entity_id: page.id, admin_id: user?.id, admin_name: user?.full_name });
    let persistError = await persistToSupabase('pages', { id: updatedPage.id, slug: updatedPage.slug, title: updatedPage.title, content: updatedPage.content, meta_title: updatedPage.meta_title, meta_description: updatedPage.meta_description, is_published: updatedPage.is_published });
    if (!persistError) {
      for (const sec of updatedSections) {
        persistError = await persistToSupabase('page_sections', { id: sec.id, page_id: sec.page_id, section_key: sec.section_key, heading: sec.heading, description: sec.description, image_url: sec.image_url || null, content: sec.content, display_order: sec.display_order, is_visible: sec.is_visible });
        if (persistError) break;
      }
    }
    if (persistError) { setSaving(false); show('error', `Could not save to the database: ${persistError}`); void reload(); return; }
    setSaving(false);
    show('success', 'Page saved, the live website has been updated.');
  }

  if (!page) return <p className="text-sm text-slate-500">No pages found.</p>;

  return (
    <>
      <AdminPageHeader title="Page Management" description="Edit content, sections and SEO. Saves go live instantly." />
      <Toast toast={toast} />

      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Select page">
        {data.pages.map(p => (
          <button key={p.id} role="tab" aria-selected={p.slug === selectedSlug} onClick={() => selectPage(p.slug)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${p.slug === selectedSlug ? 'bg-navy text-white' : 'border border-slate-300 bg-white text-navy hover:border-brand-400'}`}>
            {PAGE_LABELS[p.slug] ?? p.title}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6" aria-label="Page content">
            <h2 className="text-base font-extrabold text-navy">Page Content</h2>
            <div className="mt-4 space-y-4">
              <Field label="Page Title (internal)">
                <input className="input" value={activePage?.title ?? ''} onChange={e => editPage({ title: e.target.value })} />
              </Field>
              <Field label="Main Page Content" hint="Headings/body text shown on this page. Line breaks create new paragraphs.">
                <textarea className="input min-h-[160px]" value={activePage?.content ?? ''} onChange={e => editPage({ content: e.target.value })} />
              </Field>
            </div>
          </section>

          <section className="card p-5 sm:p-6" aria-label="Page sections">
            <h2 className="text-base font-extrabold text-navy">Sections on This Page</h2>
            <p className="mt-1 text-sm text-slate-500">Edit or hide each section.</p>
            <div className="mt-5 space-y-5">
              {activeSections.length === 0 && <p className="text-sm text-slate-500">No editable sections on this page, use Page Content above.</p>}
              {activeSections.map(sec => (
                <div key={sec.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-bold capitalize text-navy">{sec.section_key.replace(/_/g, ' ')}</span>
                    <Toggle checked={sec.is_visible} onChange={v => editSection(sec.id, { is_visible: v })} label={sec.is_visible ? 'Visible' : 'Hidden'} />
                  </div>
                  <div className="mt-3 space-y-3">
                    <Field label="Section Heading">
                      <input className="input" value={sec.heading} onChange={e => editSection(sec.id, { heading: e.target.value })} />
                    </Field>
                    <Field label="Section Description / Text">
                      <textarea className="input min-h-[80px]" value={sec.description} onChange={e => editSection(sec.id, { description: e.target.value })} />
                    </Field>
                    {sec.section_key === 'why_choose_us' || sec.section_key === 'values' ? (
                      <Field label="List Items (one per line after saving format)" hint="Items separated by |, e.g. Item One|Item Two">
                        <textarea className="input min-h-[70px]" value={sec.content} onChange={e => editSection(sec.id, { content: e.target.value })} />
                      </Field>
                    ) : (
                      <Field label="Supporting / List Content (optional)">
                        <textarea className="input min-h-[60px]" value={sec.content} onChange={e => editSection(sec.id, { content: e.target.value })} placeholder="Optional extra content for this section" />
                      </Field>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5" aria-label="Publication and SEO">
            <h2 className="text-base font-extrabold text-navy">Publication & SEO</h2>
            <div className="mt-4 space-y-4">
              <Toggle checked={!!activePage?.is_published} onChange={v => editPage({ is_published: v })} label="Page Published" />
              <Field label="SEO Title">
                <input className="input" value={activePage?.meta_title ?? ''} onChange={e => editPage({ meta_title: e.target.value })} />
              </Field>
              <Field label="SEO Description">
                <textarea className="input min-h-[80px]" value={activePage?.meta_description ?? ''} onChange={e => editPage({ meta_description: e.target.value })} />
              </Field>
              <p className="flex items-center gap-2 text-xs text-slate-400"><Eye className="h-4 w-4" /> URL slug: <code className="font-semibold text-slate-600">/{page.slug}</code></p>
            </div>
          </section>
          <div className="card p-5">
            <button onClick={save} disabled={saving} className="btn-primary w-full py-3">
              <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
            <Link to={page.slug === 'home' ? '/' : `/${page.slug}`} target="_blank" className="btn-outline mt-3 w-full">
              <ExternalLink className="h-4 w-4" /> Preview Live Page
            </Link>
            <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-slate-400">
              {page.is_published ? <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <EyeOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
              {saving ? 'Publishing…' : 'Refresh the live page after saving.'}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
