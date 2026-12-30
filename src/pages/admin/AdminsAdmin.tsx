import { useMemo, useState } from 'react';
import { Plus, Pencil, ShieldCheck, Shield, UserCheck, UserX, KeyRound } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { useAuth } from '../../context/AuthContext';
import { AdminPageHeader, Modal, Toggle, Field, useToast, Toast } from '../../components/admin/ui';
import { createId } from '../../lib/seed';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/utils';
import type { Profile, Role } from '../../types';

const emptyForm = (): Profile => ({ id: '', full_name: '', email: '', role: 'content_manager', is_active: true, password: '' });

export default function AdminsAdmin() {
  const { data, update, reload, persistToSupabase } = useCms();
  const { user } = useAuth();
  const { toast, show } = useToast();
  const [editing, setEditing] = useState<Profile | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const supabaseMode = Boolean(supabase);

  const profiles = useMemo(() => [...data.profiles].sort((a, b) => (a.role === b.role ? 0 : a.role === 'super_admin' ? -1 : 1)), [data.profiles]);

  function openCreate() { setEditing(emptyForm()); setModalOpen(true); }
  function openEdit(p: Profile) { setEditing({ ...p, password: '' }); setModalOpen(true); }
  function patch(p: Partial<Profile>) { if (editing) setEditing({ ...editing, ...p }); }

  async function save() {
    if (!editing || !editing.full_name.trim() || !editing.email.trim()) { show('error', 'Please enter the name and email.'); return; }
    const isSelf = editing.id && editing.id === user?.id;
    if (isSelf && editing.id && data.profiles.find(p => p.id === editing.id)?.role === 'super_admin' && editing.role !== 'super_admin') {
      show('error', 'You cannot demote your own Super Admin account.'); return;
    }
    setBusy(true);
    if (supabaseMode) {
      // Auth users are created in Supabase Auth (Authentication → Users → Add user).
      // Here we only manage the linked profile row (id = auth user UUID).
      if (!editing.id && !editing.id.trim()) { setBusy(false); show('error', 'In Supabase mode, first create the user in Supabase Authentication, then paste their UUID here. See the instructions below.'); return; }
      const record = { ...editing, id: editing.id.trim() };
      await update(draft => ({
        ...draft,
        profiles: draft.profiles.some(p => p.id === record.id) ? draft.profiles.map(p => p.id === record.id ? record : p) : [...draft.profiles, record as Profile],
      }), { action: `Updated administrator ${record.full_name} (${record.role})`, entity_type: 'profile', entity_id: record.id, admin_id: user?.id, admin_name: user?.full_name });
      const persistError = await persistToSupabase('profiles', { id: record.id, full_name: record.full_name, email: record.email, role: record.role, is_active: record.is_active });
      if (persistError) { setBusy(false); show('error', `Could not save to the database: ${persistError}`); void reload(); return; }
      setBusy(false); setModalOpen(false);
      show('success', 'Administrator profile saved.');
      return;
    }
    // Local-demo mode: passwords are stored locally only for this demo build.
    if (!editing.id && (!editing.password || editing.password.length < 8)) { setBusy(false); show('error', 'Set a password of at least 8 characters for the new administrator.'); return; }
    const record: Profile = { ...editing, id: editing.id || createId('admin'), password: editing.password || data.profiles.find(p => p.id === editing.id)?.password };
    await update(draft => ({
      ...draft,
      profiles: draft.profiles.some(p => p.id === record.id) ? draft.profiles.map(p => p.id === record.id ? record : p) : [...draft.profiles, record],
    }), { action: `${draftAction(record)} administrator ${record.full_name} (${record.role})`, entity_type: 'profile', entity_id: record.id, admin_id: user?.id, admin_name: user?.full_name });
    setBusy(false); setModalOpen(false);
    show('success', 'Administrator saved.');
  }
  const draftAction = (r: Profile) => data.profiles.some(p => p.id === r.id) ? 'Updated' : 'Created';

  async function toggleActive(p: Profile) {
    if (p.id === user?.id) { show('error', 'You cannot deactivate your own account.'); return; }
    const next = { ...p, is_active: !p.is_active };
    await update(draft => ({ ...draft, profiles: draft.profiles.map(x => x.id === p.id ? next : x) }),
      { action: `${next.is_active ? 'Activated' : 'Deactivated'} administrator ${p.full_name}`, entity_type: 'profile', entity_id: p.id, admin_id: user?.id, admin_name: user?.full_name });
    const persistError = await persistToSupabase('profiles', { id: p.id, is_active: next.is_active });
    if (persistError) { show('error', `Could not save to the database: ${persistError}`); return; }
    show('success', next.is_active ? 'Account activated.' : 'Account deactivated, they can no longer sign in.');
  }

  return (
    <>
      <AdminPageHeader title="Administrators" description="Super Admin only. No public registration."
        action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Administrator</button>} />
      <Toast toast={toast} />

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[620px]">
          <thead className="border-b border-slate-100 bg-mist"><tr>
            <th className="th">Administrator</th><th className="th">Role</th><th className="th">Status</th><th className="th">Created</th><th className="th text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {profiles.map(p => (
              <tr key={p.id} className="hover:bg-mist/60">
                <td className="td">
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">{p.full_name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>
                    <span><span className="block font-bold">{p.full_name}{p.id === user?.id && <span className="ml-2 badge bg-brand-50 text-brand-700">You</span>}</span><span className="block text-xs text-slate-500">{p.email}</span></span>
                  </span>
                </td>
                <td className="td">
                  {p.role === 'super_admin'
                    ? <span className="badge bg-navy text-white"><ShieldCheck className="mr-1 h-3.5 w-3.5" /> Super Admin</span>
                    : <span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200"><Shield className="mr-1 h-3.5 w-3.5" /> Content Manager</span>}
                </td>
                <td className="td">{p.is_active ? <span className="badge bg-green-50 text-green-700 ring-1 ring-green-200">Active</span> : <span className="badge bg-red-50 text-red-700 ring-1 ring-red-200">Inactive</span>}</td>
                <td className="td text-slate-500">{formatDate(p.created_at)}</td>
                <td className="td">
                  <span className="flex items-center justify-end gap-1.5">
                    <button onClick={() => toggleActive(p)} className="btn-outline btn-sm">
                      {p.is_active ? <><UserX className="h-3.5 w-3.5" /> Deactivate</> : <><UserCheck className="h-3.5 w-3.5" /> Activate</>}
                    </button>
                    <button onClick={() => openEdit(p)} aria-label={`Edit ${p.full_name}`} className="rounded-lg p-2 text-slate-600 hover:bg-brand-50 hover:text-brand-700"><Pencil className="h-4 w-4" /></button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 space-y-4">
        <div className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-navy"><KeyRound className="h-5 w-5 text-brand-500" /> How administrator accounts work</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
            <li><strong className="text-navy">Super Admin</strong>, everything, including settings and administrators.</li>
            <li><strong className="text-navy">Content Manager</strong>, content only; no settings or administrator access (enforced by database RLS).</li>
            <li>Roles come from the <code className="font-semibold">profiles</code> table, nobody can promote themselves.</li>
            <li>Deactivated accounts cannot sign in. Passwords are hashed by Supabase Auth.</li>
          </ul>
        </div>
        {supabaseMode && (
          <div className="card border-l-4 border-l-brand-500 p-5 sm:p-6">
            <h2 className="text-base font-extrabold text-navy">Creating an administrator (Supabase mode)</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
              <li>In the <strong>Supabase Dashboard → Authentication → Users</strong>, click <em>Add user</em>, enter the email + a strong password, and tick “Auto Confirm User”.</li>
              <li>Copy the new user's <strong>UUID</strong>.</li>
              <li>Click <em>Add Administrator</em> above, paste the UUID, full name, email and role, or insert a row into <code className="font-semibold">public.profiles</code> via the SQL editor while signed in as Super Admin (see README).</li>
              <li>Ask the administrator to sign in at <code className="font-semibold">/admin/login</code> and use “Forgot password” to set their own password if needed.</li>
            </ol>
          </div>
        )}
      </div>

      <Modal open={modalOpen} title={editing?.id && data.profiles.some(p => p.id === editing.id) ? 'Edit Administrator' : 'Add Administrator'} onClose={() => setModalOpen(false)}>
        {editing && (
          <div className="space-y-5">
            {supabaseMode && (
              <Field label="Supabase Auth User UUID *" hint="Required for a new administrator. Leave unchanged when editing.">
                <input className="input font-mono text-xs" value={editing.id} onChange={e => patch({ id: e.target.value })} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
              </Field>
            )}
            <Field label="Full Name">
              <input className="input" value={editing.full_name} onChange={e => patch({ full_name: e.target.value })} />
            </Field>
            <Field label="Email Address">
              <input type="email" className="input" value={editing.email} onChange={e => patch({ email: e.target.value })} disabled={supabaseMode && !!data.profiles.some(p => p.id === editing.id)} />
            </Field>
            {!supabaseMode && (
              <Field label={editing.id ? 'New Password (leave blank to keep current)' : 'Password *'} hint="At least 8 characters. Local demo mode only, in production Supabase Auth handles passwords.">
                <input type="password" className="input" value={editing.password || ''} onChange={e => patch({ password: e.target.value })} autoComplete="new-password" />
              </Field>
            )}
            <Field label="Role">
              <select className="input" value={editing.role} onChange={e => patch({ role: e.target.value as Role })}>
                <option value="content_manager">Content Manager</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </Field>
            <Toggle checked={editing.is_active} onChange={v => patch({ is_active: v })} label="Account Active" />
            <div className="flex justify-end gap-2.5 pt-1">
              <button className="btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save Administrator'}</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
