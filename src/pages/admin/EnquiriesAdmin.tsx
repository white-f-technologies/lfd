import { useEffect, useMemo, useState } from 'react';
import { Search, Trash2, Mail, Phone, MessageCircle, Save } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { useAuth } from '../../context/AuthContext';
import { AdminPageHeader, ConfirmDialog, EmptyState, Field, useToast, Toast } from '../../components/admin/ui';
import { supabase } from '../../lib/supabase';
import { formatDateTime, whatsappLink } from '../../lib/utils';
import type { ContactEnquiry, EnquiryStatus } from '../../types';

const STATUSES: EnquiryStatus[] = ['New', 'Read', 'In Progress', 'Resolved'];

const statusCls: Record<EnquiryStatus, string> = {
  'New': 'bg-accent-500 text-white',
  'Read': 'bg-brand-50 text-brand-700 ring-1 ring-brand-200',
  'In Progress': 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  'Resolved': 'bg-green-50 text-green-700 ring-1 ring-green-200',
};

export default function EnquiriesAdmin() {
  const { data, update, deleteFromSupabase, reload } = useCms();
  const { user } = useAuth();
  const { toast, show } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [deleting, setDeleting] = useState<ContactEnquiry | null>(null);
  const [busy, setBusy] = useState(false);

  // In Supabase mode, always load fresh enquiries (private data, never cached publicly).
  // Also migrates any enquiries submitted while the site ran in local-only mode
  // (still sitting in this browser's storage) into the database, once.
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    (async () => {
      const { data: rows, error } = await supabase!.from('contact_enquiries').select('*').order('created_at', { ascending: false }).limit(500);
      if (cancelled || error || !rows) return;
      let remote = rows as ContactEnquiry[];
      try {
        const raw = localStorage.getItem('lfd_cms_v1');
        const pending: ContactEnquiry[] = raw ? (JSON.parse(raw).enquiries ?? []) : [];
        const known = new Set(remote.map(e => `${e.email}|${e.subject}|${e.message}`));
        const missing = pending.filter(e => e?.email && e?.message && !known.has(`${e.email}|${e.subject}|${e.message}`));
        if (missing.length) {
          await supabase!.from('contact_enquiries').insert(missing.map(e => ({
            full_name: e.full_name, email: e.email, phone: e.phone,
            service_interested: e.service_interested || null, subject: e.subject,
            message: e.message, status: 'New',
          })));
          const again = await supabase!.from('contact_enquiries').select('*').order('created_at', { ascending: false }).limit(500);
          if (!cancelled && !again.error && again.data) remote = again.data as ContactEnquiry[];
        }
      } catch { /* local migration is best-effort */ }
      if (!cancelled) void update(draft => ({ ...draft, enquiries: remote }));
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Instant refresh when a new enquiry is submitted in another tab of this browser
  useEffect(() => {
    if (!supabase) return;
    const onPing = (e: StorageEvent) => {
      if (e.key !== 'lfd_enquiry_ping') return;
      supabase!.from('contact_enquiries').select('*').order('created_at', { ascending: false }).limit(500)
        .then(({ data: rows, error }) => {
          if (!error && rows) void update(draft => ({ ...draft, enquiries: rows as ContactEnquiry[] }));
        });
    };
    window.addEventListener('storage', onPing);
    return () => window.removeEventListener('storage', onPing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const servicesSeen = useMemo(() => [...new Set(data.enquiries.map(e => e.service_interested).filter(Boolean))], [data.enquiries]);

  const filtered = useMemo(() => data.enquiries.filter(e => {
    const q = search.toLowerCase();
    const matchesSearch = !q || [e.full_name, e.email, e.phone, e.subject, e.message].some(v => (v || '').toLowerCase().includes(q));
    const matchesStatus = statusFilter === 'All' || e.status === statusFilter;
    const matchesService = serviceFilter === 'All' || e.service_interested === serviceFilter;
    return matchesSearch && matchesStatus && matchesService;
  }).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')), [data.enquiries, search, statusFilter, serviceFilter]);

  const selected = data.enquiries.find(e => e.id === selectedId) ?? null;

  useEffect(() => {
    setNotesDraft(selected?.admin_notes ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  async function changeStatus(enquiry: ContactEnquiry, status: EnquiryStatus) {
    await update(draft => ({ ...draft, enquiries: draft.enquiries.map(e => e.id === enquiry.id ? { ...e, status, updated_at: new Date().toISOString() } : e) }),
      { action: `Enquiry from ${enquiry.full_name} marked "${status}"`, entity_type: 'enquiry', entity_id: enquiry.id, admin_id: user?.id, admin_name: user?.full_name });
    if (supabase) {
      const { error } = await supabase.from('contact_enquiries').update({ status }).eq('id', enquiry.id);
      if (error) {
        show('error', `Could not save status: ${error.message}`);
        void refetchRows();
        return;
      }
      await refetchRows(); // sync from DB truth so the tag can never lie
      try { localStorage.setItem('lfd_enquiry_ping', String(Date.now())); } catch { /* ignore */ }
    }
    show('success', `Enquiry marked as ${status}.`);
  }

  async function refetchRows() {
    if (!supabase) return;
    const { data: rows, error } = await supabase.from('contact_enquiries').select('*').order('created_at', { ascending: false }).limit(500);
    if (!error && rows) void update(draft => ({ ...draft, enquiries: rows as ContactEnquiry[] }));
  }

  async function saveNotes() {
    if (!selected) return;
    await update(draft => ({ ...draft, enquiries: draft.enquiries.map(e => e.id === selected.id ? { ...e, admin_notes: notesDraft, updated_at: new Date().toISOString() } : e) }),
      { action: `Updated internal notes on enquiry from ${selected.full_name}`, entity_type: 'enquiry', entity_id: selected.id, admin_id: user?.id, admin_name: user?.full_name });
    if (supabase) {
      const { error } = await supabase.from('contact_enquiries').update({ admin_notes: notesDraft }).eq('id', selected.id);
      if (error) { show('error', `Could not save notes: ${error.message}`); void refetchRows(); return; }
    }
    show('success', 'Internal notes saved.');
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    await update(draft => ({ ...draft, enquiries: draft.enquiries.filter(e => e.id !== deleting.id) }),
      { action: `Deleted enquiry from ${deleting.full_name}`, entity_type: 'enquiry', entity_id: deleting.id, admin_id: user?.id, admin_name: user?.full_name });
    await deleteFromSupabase('contact_enquiries', deleting.id);
    if (selectedId === deleting.id) setSelectedId(null);
    setBusy(false); setDeleting(null);
    show('success', 'Enquiry deleted.');
    void reload();
  }

  return (
    <>
      <AdminPageHeader title="Enquiries" description="Contact-form messages. Private, administrators only."
        action={<button onClick={() => { void reload(); show('success', 'Enquiries refreshed.'); }} className="btn-outline">Refresh</button>} />
      <Toast toast={toast} />

      <div className="mb-5 flex flex-wrap gap-3">
        <div className="card flex min-w-[220px] flex-1 items-center gap-2 px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input className="w-full bg-transparent text-sm text-navy placeholder:text-slate-400 focus:outline-none" placeholder="Search name, email, phone, subject…" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search enquiries" />
        </div>
        <select className="input w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
          <option value="All">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input w-auto" value={serviceFilter} onChange={e => setServiceFilter(e.target.value)} aria-label="Filter by service">
          <option value="All">All Services</option>
          {servicesSeen.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          {filtered.length === 0 ? (
            <EmptyState title="No enquiries found" message={data.enquiries.length ? 'Try a different search or filter.' : 'When visitors submit the contact form, their enquiries will appear here for follow-up.'} />
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[560px]">
                <thead className="border-b border-slate-100 bg-mist"><tr>
                  <th className="th">Customer</th><th className="th">Subject</th><th className="th">Status</th><th className="th">Date</th><th className="th text-right">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map(e => (
                    <tr key={e.id} onClick={() => setSelectedId(e.id)} className={`cursor-pointer hover:bg-mist/60 ${selectedId === e.id ? 'bg-brand-50/70' : ''}`}>
                      <td className="td">
                        <span className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] font-bold text-white">{e.full_name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>
                          <span>
                            <span className="block font-bold">{e.full_name}{e.status === 'New' && <span className="ml-2 h-2 w-2 inline-block rounded-full bg-accent-500 align-middle" aria-label="New" />}</span>
                            <span className="block text-xs text-slate-500">{e.email}</span>
                          </span>
                        </span>
                      </td>
                      <td className="td">
                        <span className="block max-w-[220px] truncate font-medium">{e.subject}</span>
                        {e.service_interested && <span className="block text-xs text-slate-500">{e.service_interested}</span>}
                      </td>
                      <td className="td"><span className={`badge ${statusCls[e.status]}`}>{e.status}</span></td>
                      <td className="td whitespace-nowrap text-slate-500">{formatDateTime(e.created_at)}</td>
                      <td className="td">
                        <span className="flex justify-end gap-1" onClick={ev => ev.stopPropagation()}>
                          <button onClick={() => setDeleting(e)} aria-label={`Delete enquiry from ${e.full_name}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="h-fit">
          {selected ? (
            <div className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-navy">{selected.full_name}</h2>
                  <p className="text-xs text-slate-400">{formatDateTime(selected.created_at)}</p>
                </div>
                <span className={`badge ${statusCls[selected.status]}`}>{selected.status}</span>
              </div>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><a className="font-medium text-brand-700 hover:underline" href={`mailto:${selected.email}`}>{selected.email}</a></div>
                <div className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><a className="font-medium text-brand-700 hover:underline" href={`tel:${selected.phone.replace(/\s/g, '')}`}>{selected.phone}</a></div>
                {selected.service_interested && <p className="text-slate-600"><span className="font-semibold text-navy">Service interested in:</span> {selected.service_interested}</p>}
                <p className="text-slate-600"><span className="font-semibold text-navy">Subject:</span> {selected.subject}</p>
              </dl>
              <div className="mt-4 rounded-xl bg-mist p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{selected.message}</p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`} className="btn-primary btn-sm"><Mail className="h-3.5 w-3.5" /> Email Reply</a>
                <a href={whatsappLink(selected.phone, `Hello ${selected.full_name}, thank you for contacting ${data.settings.company_name} regarding "${selected.subject}".`)} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm"><MessageCircle className="h-3.5 w-3.5 text-green-600" /> WhatsApp</a>
              </div>
              <div className="mt-5">
                <Field label="Update Status">
                  <select className="input" value={selected.status} onChange={e => changeStatus(selected, e.target.value as EnquiryStatus)}>
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
              </div>
              <div className="mt-4">
                <Field label="Internal Notes (private)" hint="Visible only to administrators.">
                  <textarea className="input min-h-[90px]" value={notesDraft} onChange={e => setNotesDraft(e.target.value)} placeholder="e.g. Called customer, awaiting photos…" />
                </Field>
                <button onClick={saveNotes} className="btn-primary btn-sm mt-2.5"><Save className="h-3.5 w-3.5" /> Save Notes</button>
              </div>
              <button onClick={() => setDeleting(selected)} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-red-600 hover:text-red-700">
                <Trash2 className="h-4 w-4" /> Delete this enquiry (spam)
              </button>
            </div>
          ) : (
            <div className="card p-6 text-center">
              <Mail className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-navy">Select an enquiry</p>
              <p className="mt-1 text-sm text-slate-500">Select an enquiry to view it.</p>
            </div>
          )}
        </aside>
      </div>

      <ConfirmDialog open={!!deleting} title="Delete Enquiry" busy={busy}
        message={`Delete the enquiry from "${deleting?.full_name}"? This is mainly for spam submissions and cannot be undone.`}
        onCancel={() => setDeleting(null)} onConfirm={remove} />
    </>
  );
}
