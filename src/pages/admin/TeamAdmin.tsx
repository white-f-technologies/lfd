import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search, ArrowUp, ArrowDown } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { useAuth } from '../../context/AuthContext';
import { AdminPageHeader, Modal, ConfirmDialog, Toggle, StatusBadge, EmptyState, ImageUploader, Field, useToast, Toast } from '../../components/admin/ui';
import { newDbId } from '../../lib/utils';
import type { TeamMember } from '../../types';

const emptyForm = (): TeamMember => ({
  id: '', full_name: '', role: '', bio: '', photo_url: '', email: '', phone: '',
  facebook_url: '', instagram_url: '', twitter_url: '', linkedin_url: '',
  display_order: 1, is_published: true,
});

export default function TeamAdmin() {
  const { data, update, reload, persistToSupabase, deleteFromSupabase } = useCms();
  const { user } = useAuth();
  const { toast, show } = useToast();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<TeamMember | null>(null);
  const [busy, setBusy] = useState(false);

  const members = useMemo(() =>
    [...(data.teamMembers ?? [])].sort((a, b) => a.display_order - b.display_order)
      .filter(m => [m.full_name, m.role, m.bio].some(v => (v || '').toLowerCase().includes(search.toLowerCase()))),
    [data.teamMembers, search]);

  const openCreate = () => { setEditing({ ...emptyForm(), display_order: (data.teamMembers ?? []).length + 1 }); setModalOpen(true); };
  const openEdit = (m: TeamMember) => { setEditing({ ...m }); setModalOpen(true); };
  const patch = (p: Partial<TeamMember>) => { if (editing) setEditing({ ...editing, ...p }); };

  async function save() {
    if (!editing || !editing.full_name.trim()) { show('error', 'Please enter the full name.'); return; }
    if (!editing.photo_url) { show('error', 'Please upload a photo for this team member.'); return; }
    if (editing.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editing.email.trim())) { show('error', 'Please enter a valid email or leave it blank.'); return; }
    setBusy(true);
    const isNew = !(data.teamMembers ?? []).some(m => m.id === editing.id);
    const record: TeamMember = { ...editing, id: editing.id || newDbId(), updated_at: new Date().toISOString() };
    await update(draft => ({
      ...draft,
      teamMembers: isNew ? [...(draft.teamMembers ?? []), record] : (draft.teamMembers ?? []).map(m => m.id === record.id ? record : m),
    }), { action: `${isNew ? 'Added' : 'Updated'} team member ${record.full_name}`, entity_type: 'team_member', entity_id: record.id, admin_id: user?.id, admin_name: user?.full_name });
    const persistError = await persistToSupabase('team_members', {
      id: record.id, full_name: record.full_name, role: record.role, bio: record.bio,
      photo_url: record.photo_url || null, email: record.email || null, phone: record.phone,
      facebook_url: record.facebook_url, instagram_url: record.instagram_url,
      twitter_url: record.twitter_url, linkedin_url: record.linkedin_url,
      display_order: record.display_order, is_published: record.is_published,
    });
    if (persistError) {
      setBusy(false);
      show('error', `Could not save to the database: ${persistError}`);
      void reload();
      return;
    }
    setBusy(false); setModalOpen(false);
    show('success', 'Team member saved.');
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    await update(draft => ({ ...draft, teamMembers: (draft.teamMembers ?? []).filter(m => m.id !== deleting.id) }),
      { action: `Deleted team member ${deleting.full_name}`, entity_type: 'team_member', entity_id: deleting.id, admin_id: user?.id, admin_name: user?.full_name });
    await deleteFromSupabase('team_members', deleting.id);
    setBusy(false); setDeleting(null);
    show('success', 'Team member deleted.');
  }

  async function move(member: TeamMember, dir: -1 | 1) {
    const ordered = [...(data.teamMembers ?? [])].sort((a, b) => a.display_order - b.display_order);
    const other = ordered[ordered.findIndex(m => m.id === member.id) + dir];
    if (!other) return;
    await update(draft => ({
      ...draft,
      teamMembers: (draft.teamMembers ?? []).map(m =>
        m.id === member.id ? { ...m, display_order: other.display_order }
        : m.id === other.id ? { ...m, display_order: member.display_order } : m),
    }));
    await persistToSupabase('team_members', { id: member.id, display_order: other.display_order });
    await persistToSupabase('team_members', { id: other.id, display_order: member.display_order });
    show('success', 'Team order updated.');
  }

  async function togglePublished(member: TeamMember) {
    const next = { ...member, is_published: !member.is_published };
    await update(draft => ({ ...draft, teamMembers: (draft.teamMembers ?? []).map(m => m.id === member.id ? next : m) }),
      { action: `${next.is_published ? 'Published' : 'Unpublished'} team member ${member.full_name}`, entity_type: 'team_member', entity_id: member.id, admin_id: user?.id, admin_name: user?.full_name });
    await persistToSupabase('team_members', { id: member.id, is_published: next.is_published });
    show('success', next.is_published ? 'Team member is now shown on the website.' : 'Team member hidden from the website.');
  }

  return (
    <>
      <AdminPageHeader title="Team Members" description="Add people with their photo and details. Published members appear on the homepage and About page."
        action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Member</button>} />
      <Toast toast={toast} />

      <div className="card mb-5 flex items-center gap-2 px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <input className="w-full bg-transparent text-sm text-navy placeholder:text-slate-400 focus:outline-none" placeholder="Search team members…" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search team members" />
      </div>

      {members.length === 0 ? (
        <EmptyState title="No team members yet" message={search ? 'Try a different search.' : 'Add your first team member with a photo to show the “Meet Our Team” section on the website.'}
          action={!search ? <button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Member</button> : undefined} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {members.map(member => (
            <article key={member.id} className="card flex flex-col overflow-hidden">
              {member.photo_url
                ? <img src={member.photo_url} alt={member.full_name} className="h-56 w-full object-cover object-top" />
                : <div className="flex h-56 items-center justify-center bg-brand-50 text-xs font-semibold uppercase tracking-wide text-brand-600">No photo</div>}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-2">
                  <StatusBadge published={member.is_published} />
                  <span className="text-xs text-slate-400">Order {member.display_order}</span>
                </div>
                <h3 className="mt-2.5 font-extrabold text-navy">{member.full_name}</h3>
                {member.role && <p className="text-sm font-semibold text-accent-600">{member.role}</p>}
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-3">{member.bio || 'No bio yet.'}</p>
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-4">
                  <button onClick={() => togglePublished(member)} className="btn-outline btn-sm">{member.is_published ? 'Unpublish' : 'Publish'}</button>
                  <button onClick={() => openEdit(member)} className="btn-primary btn-sm"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                  <span className="ml-auto inline-flex items-center">
                    <button onClick={() => move(member, -1)} aria-label={`Move ${member.full_name} up`} className="rounded p-1.5 text-slate-500 hover:bg-mist hover:text-brand-600"><ArrowUp className="h-4 w-4" /></button>
                    <button onClick={() => move(member, 1)} aria-label={`Move ${member.full_name} down`} className="rounded p-1.5 text-slate-500 hover:bg-mist hover:text-brand-600"><ArrowDown className="h-4 w-4" /></button>
                    <button onClick={() => setDeleting(member)} aria-label={`Delete ${member.full_name}`} className="rounded p-1.5 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title={editing?.id && (data.teamMembers ?? []).some(m => m.id === editing.id) ? 'Edit Team Member' : 'Add Team Member'} onClose={() => setModalOpen(false)} wide>
        {editing && (
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full Name *">
                <input className="input" maxLength={120} value={editing.full_name} onChange={e => patch({ full_name: e.target.value })} placeholder="e.g. Jane Mukisa" />
              </Field>
              <Field label="Role / Position">
                <input className="input" maxLength={120} value={editing.role} onChange={e => patch({ role: e.target.value })} placeholder="e.g. Founder and Lead Developer" />
              </Field>
            </div>
            <Field label="Bio">
              <textarea className="input min-h-[90px]" maxLength={2000} value={editing.bio} onChange={e => patch({ bio: e.target.value })} placeholder="A sentence or two about this person and what they do." />
            </Field>
            <ImageUploader label="Photo *" bucket="team-images" value={editing.photo_url} onChange={url => patch({ photo_url: url })}
              hint="Portrait photo recommended · JPG, PNG, WebP or GIF · max 5 MB" />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Email (optional)">
                <input type="email" className="input" value={editing.email} onChange={e => patch({ email: e.target.value })} placeholder="name@example.com" />
              </Field>
              <Field label="Phone (optional)">
                <input type="tel" className="input" maxLength={30} value={editing.phone} onChange={e => patch({ phone: e.target.value })} placeholder="+256 ..." />
              </Field>
              <Field label="Facebook URL (optional)">
                <input className="input" value={editing.facebook_url} onChange={e => patch({ facebook_url: e.target.value })} placeholder="https://facebook.com/..." />
              </Field>
              <Field label="Instagram URL (optional)">
                <input className="input" value={editing.instagram_url} onChange={e => patch({ instagram_url: e.target.value })} placeholder="https://instagram.com/..." />
              </Field>
              <Field label="X (Twitter) URL (optional)">
                <input className="input" value={editing.twitter_url} onChange={e => patch({ twitter_url: e.target.value })} placeholder="https://x.com/..." />
              </Field>
              <Field label="LinkedIn URL (optional)">
                <input className="input" value={editing.linkedin_url} onChange={e => patch({ linkedin_url: e.target.value })} placeholder="https://linkedin.com/in/..." />
              </Field>
              <Field label="Display Order">
                <input type="number" min={1} className="input" value={editing.display_order} onChange={e => patch({ display_order: Number(e.target.value) || 1 })} />
              </Field>
            </div>
            <div className="rounded-xl bg-mist p-4">
              <Toggle checked={editing.is_published} onChange={v => patch({ is_published: v })} label="Published (shown on website)" />
            </div>
            <div className="flex justify-end gap-2.5 pt-1">
              <button className="btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save Member'}</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!deleting} title="Delete Team Member" busy={busy}
        message={`Delete ${deleting?.full_name} from the team? They will be removed from the website immediately.`}
        onCancel={() => setDeleting(null)} onConfirm={remove} />
    </>
  );
}
