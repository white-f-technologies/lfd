import { Link } from 'react-router-dom';
import { Mail, MailOpen, Briefcase, FolderKanban, FileLock2, MessageSquareQuote, Activity, ArrowRight, Database } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCms } from '../../context/CmsContext';
import { AdminPageHeader } from '../../components/admin/ui';
import { formatDateTime } from '../../lib/utils';
import { supabase } from '../../lib/supabase';

function StatCard({ Icon, label, value, sub, to, accent }: { Icon: any; label: string; value: number; sub?: string; to?: string; accent?: boolean }) {
  const inner = (
    <>
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${accent ? 'bg-accent-500/15 text-accent-600' : 'bg-brand-500/10 text-brand-600'}`}>
        <Icon className="h-5 w-5" />
      </span>
      <span className="mt-4 block text-3xl font-extrabold tracking-tight text-navy">{value}</span>
      <span className="mt-1 block text-sm font-semibold text-slate-600">{label}</span>
      {sub && <span className="mt-0.5 block text-xs text-slate-400">{sub}</span>}
    </>
  );
  const cls = 'card block p-5 transition hover:shadow-lift';
  return to ? <Link to={to} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export default function Dashboard() {
  const { data, backend } = useCms();
  // Live counts straight from the database in Supabase mode (state may lag).
  const [liveCounts, setLiveCounts] = useState<{ total: number; fresh: number } | null>(null);
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    const load = async () => {
      const [{ count: total }, { count: fresh }] = await Promise.all([
        supabase!.from('contact_enquiries').select('*', { count: 'exact', head: true }),
        supabase!.from('contact_enquiries').select('*', { count: 'exact', head: true }).eq('status', 'New'),
      ]);
      if (!cancelled && total !== null) setLiveCounts({ total, fresh: fresh ?? 0 });
    };
    void load();
    const t = window.setInterval(load, 15000);
    const onPing = (e: StorageEvent) => { if (e.key === 'lfd_enquiry_ping') void load(); };
    window.addEventListener('storage', onPing);
    return () => { cancelled = true; window.clearInterval(t); window.removeEventListener('storage', onPing); };
  }, []);
  // Activity log straight from the database (admins only, RLS-enforced)
  const [dbLogs, setDbLogs] = useState<{ id: string; action: string; admin_name?: string; created_at?: string }[] | null>(null);
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    supabase.from('activity_logs').select('id, action, created_at, profiles:admin_id(full_name)').order('created_at', { ascending: false }).limit(8)
      .then(({ data: rows, error }) => {
        if (cancelled || error || !rows) return;
        setDbLogs(rows.map((r: any) => ({ id: r.id, action: r.action, admin_name: r.profiles?.full_name ?? 'Administrator', created_at: r.created_at })));
      });
    return () => { cancelled = true; };
  }, []);
  const totalEnquiries = liveCounts?.total ?? data.enquiries.length;
  const newEnquiries = liveCounts?.fresh ?? data.enquiries.filter(e => e.status === 'New').length;
  const publishedProjects = data.projects.filter(p => p.is_published).length;
  const draftProjects = data.projects.filter(p => !p.is_published).length;
  const publishedTestimonials = data.testimonials.filter(t => t.is_approved && t.is_published).length;
  const recentEnquiries = data.enquiries.slice(0, 5);
  const recentLogs = dbLogs ?? data.logs.slice(0, 8);

  // Simple enquiry chart: last 7 days counts from real records
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const key = d.toDateString();
    const label = d.toLocaleDateString('en-GB', { weekday: 'short' });
    const count = data.enquiries.filter(e => e.created_at && new Date(e.created_at).toDateString() === key).length;
    return { label, count };
  });
  const maxCount = Math.max(1, ...last7.map(x => x.count));

  return (
    <>
      <AdminPageHeader
        title="Dashboard Overview"
        action={
          <span className={`badge ${backend === 'supabase' ? 'bg-green-50 text-green-700 ring-1 ring-green-200' : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'}`}>
            <Database className="mr-1.5 h-3.5 w-3.5" /> {backend === 'supabase' ? 'Connected to Supabase' : 'Local mode, connect Supabase in README'}
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard Icon={Mail} label="Total Enquiries" value={totalEnquiries} to="/admin/enquiries" />
        <StatCard Icon={MailOpen} label="New Enquiries" value={newEnquiries} sub="Awaiting response" to="/admin/enquiries" accent />
        <StatCard Icon={Briefcase} label="Total Services" value={data.services.length} sub={`${data.services.filter(s => s.is_published).length} published`} to="/admin/services" />
        <StatCard Icon={FolderKanban} label="Published Projects" value={publishedProjects} to="/admin/portfolio" />
        <StatCard Icon={FileLock2} label="Draft Projects" value={draftProjects} sub="Not visible publicly" to="/admin/portfolio" accent />
        <StatCard Icon={MessageSquareQuote} label="Published Testimonials" value={publishedTestimonials} to="/admin/testimonials" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-navy">Enquiries, Last 7 Days</h2>
            <Link to="/admin/enquiries" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700">View all <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="mt-6 flex h-44 items-end gap-3 sm:gap-5" role="img" aria-label={`Enquiries chart. Total in last 7 days: ${last7.reduce((a, b) => a + b.count, 0)}`}>
            {last7.map((d, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-xs font-bold text-navy">{d.count}</span>
                <div className="w-full max-w-[44px] rounded-t-lg bg-brand-500 transition-all" style={{ height: `${Math.max(6, (d.count / maxCount) * 120)}px` }} />
                <span className="text-[11px] font-medium text-slate-400">{d.label}</span>
              </div>
            ))}
          </div>
          {totalEnquiries === 0 && (
            <p className="mt-4 text-center text-sm text-slate-500">No enquiries yet. Submissions from the website contact form will appear here automatically.</p>
          )}

          <h3 className="mt-8 border-t border-slate-100 pt-5 text-sm font-bold uppercase tracking-wider text-slate-500">Recent Enquiries</h3>
          {recentEnquiries.length ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {recentEnquiries.map(e => (
                <li key={e.id} className="flex items-center gap-3 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{e.full_name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-navy">{e.full_name} <span className="font-medium text-slate-400">· {e.subject}</span></span>
                    <span className="block truncate text-xs text-slate-500">{formatDateTime(e.created_at)}</span>
                  </span>
                  <span className={`badge shrink-0 ${e.status === 'New' ? 'bg-accent-500 text-white' : 'bg-mist text-slate-600 ring-1 ring-slate-200'}`}>{e.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Nothing here yet.</p>
          )}
        </div>

        <div className="card h-fit p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-navy"><Activity className="h-5 w-5 text-brand-500" /> Recent Activity</h2>
          {recentLogs.length ? (
            <ul className="mt-4 space-y-3.5">
              {recentLogs.map(log => (
                <li key={log.id} className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-400" />
                  <span>
                    <span className="block text-sm font-medium leading-snug text-navy">{log.action}</span>
                    <span className="block text-xs text-slate-400">{log.admin_name} · {formatDateTime(log.created_at)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Your recent actions will appear here.
            </p>
          )}
          <div className="mt-6 rounded-xl bg-mist p-4">
            <p className="text-sm font-bold text-navy">Quick actions</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link to="/admin/portfolio" className="btn-primary btn-sm">Add Project</Link>
              <Link to="/admin/services" className="btn-outline btn-sm">Add Service</Link>
              <Link to="/admin/enquiries" className="btn-outline btn-sm">Review Enquiries</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
