import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FileText, Briefcase, FolderKanban, Image as ImageIcon, Mail,
  MessageSquareQuote, Settings, ShieldCheck, LogOut, Menu, X, ExternalLink, ChevronLeft, ChevronRight, GalleryHorizontal, Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCms } from '../../context/CmsContext';
import { supabase } from '../../lib/supabase';
import { applyFavicon } from '../../lib/utils';

export default function AdminLayout() {
  const { user, logout, isSuperAdmin } = useAuth();
  const { data } = useCms();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    document.title = `Dashboard | ${data.settings.company_name} Admin`;
    applyFavicon(data.settings.logo_url || data.settings.favicon_url || undefined);
  }, [data.settings.company_name, data.settings.logo_url, data.settings.favicon_url]);

  async function handleLogout() {
    await logout();
    navigate('/admin/login', { replace: true });
  }

  // Live "New" badge in Supabase mode (polls the DB count; falls back to loaded state)
  const [liveNew, setLiveNew] = useState<number | null>(null);
  useEffect(() => {
    if (!supabase || !user) return;
    let cancelled = false;
    const load = async () => {
      const { count } = await supabase!.from('contact_enquiries').select('*', { count: 'exact', head: true }).eq('status', 'New');
      if (!cancelled && count !== null) setLiveNew(count);
    };
    void load();
    const t = window.setInterval(load, 15000);
    const onPing = (e: StorageEvent) => { if (e.key === 'lfd_enquiry_ping') void load(); };
    window.addEventListener('storage', onPing);
    return () => { cancelled = true; window.clearInterval(t); window.removeEventListener('storage', onPing); };
  }, [user]);
  const newEnquiries = liveNew ?? data.enquiries.filter(e => e.status === 'New').length;

  const navItems = [
    { to: '/admin', label: 'Dashboard Overview', Icon: LayoutDashboard, end: true },
    { to: '/admin/pages', label: 'Page Management', Icon: FileText },
    { to: '/admin/hero-slides', label: 'Hero Slider', Icon: GalleryHorizontal },
    { to: '/admin/services', label: 'Services', Icon: Briefcase },
    { to: '/admin/portfolio', label: 'Portfolio', Icon: FolderKanban },
    { to: '/admin/media', label: 'Media Library', Icon: ImageIcon },
    { to: '/admin/enquiries', label: 'Enquiries', Icon: Mail, badge: newEnquiries || undefined },
    { to: '/admin/testimonials', label: 'Testimonials', Icon: MessageSquareQuote },
    { to: '/admin/team', label: 'Team Members', Icon: Users },
    { to: '/admin/settings', label: 'Website Settings', Icon: Settings },
    ...(isSuperAdmin ? [{ to: '/admin/admins', label: 'Administrators', Icon: ShieldCheck }] : []),
  ];

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-brand-500 text-white shadow-sm' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-700'}`;

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-4">
        {data.settings.logo_url ? (
          <img src={data.settings.logo_url} alt={data.settings.company_name} className="h-9 w-auto max-w-[140px] shrink-0 object-contain" />
        ) : (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20V9l8-5 8 5v11" /><path d="M9 20v-6h6v6" /></svg>
          </span>
        )}
        {!collapsed && (
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[15px] font-extrabold text-navy">{data.settings.company_name}</span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-slate-400">Admin Panel</span>
          </span>
        )}
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {navItems.map(({ to, label, Icon, end, badge }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} className={linkCls} title={collapsed ? label : undefined}>
            <Icon className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="flex-1 truncate">{label}</span>}
            {!collapsed && badge ? <span className="badge bg-accent-500 text-white">{badge}</span> : null}
            {collapsed && badge ? <span className="absolute -ml-1 -mt-4 ml-3 h-2 w-2 rounded-full bg-accent-500" /> : null}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-100 px-3 py-3">
        <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-brand-50 hover:text-brand-700">
          <ExternalLink className="h-5 w-5 shrink-0" /> {!collapsed && 'View Live Website'}
        </Link>
        <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">
          <LogOut className="h-5 w-5 shrink-0" /> {!collapsed && 'Logout'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-mist">
      {/* Desktop sidebar */}
      <aside className={`sticky top-0 hidden h-screen shrink-0 border-r border-slate-200 bg-white transition-all lg:block ${collapsed ? 'w-[72px]' : 'w-64'}`}>
        {sidebarContent}
        <button onClick={() => setCollapsed(v => !v)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3 top-20 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow hover:text-brand-600">
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-navy/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-white shadow-lift">
            <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 rounded-lg p-2 text-slate-500 hover:bg-mist"><X className="h-5 w-5" /></button>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <button onClick={() => setMobileOpen(true)} aria-label="Open admin menu" className="rounded-lg p-2 text-navy hover:bg-mist lg:hidden"><Menu className="h-6 w-6" /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-navy">Welcome back{user ? `, ${user.full_name.split(' ')[0]}` : ''}</p>
            <p className="truncate text-xs text-slate-500">
              {user?.role === 'super_admin' ? 'Super Admin' : 'Content Manager'} · {data.settings.company_name} Dashboard
            </p>
          </div>
          <Link to="/" className="btn-outline btn-sm hidden sm:inline-flex"><ExternalLink className="h-3.5 w-3.5" /> View Website</Link>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-xs font-bold text-white" aria-hidden="true">
              {(user?.full_name || 'A').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
            </span>
            <span className="hidden min-w-0 md:block">
              <span className="block max-w-[160px] truncate text-sm font-bold text-navy">{user?.full_name}</span>
              <span className="block max-w-[160px] truncate text-xs text-slate-500">{user?.email}</span>
            </span>
          </div>
          <button onClick={handleLogout} aria-label="Logout" className="rounded-lg p-2 text-red-600 hover:bg-red-50"><LogOut className="h-5 w-5" /></button>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
        <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-400">
          {data.settings.company_name} Admin · Saves go live instantly.
        </footer>
      </div>
    </div>
  );
}
