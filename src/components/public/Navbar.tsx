import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Phone, Mail, ArrowRight, Search, UserRound, Minus, Plus, Home, Briefcase, FolderKanban, Headset } from 'lucide-react';
import Logo from './Logo';
import { useCms } from '../../context/CmsContext';
import { applyFontScale, storedFontScale } from '../../lib/utils';
import { whatsappLink } from '../../lib/utils';
import { MessageCircle } from 'lucide-react';
import { Facebook, Instagram, Twitter, Linkedin } from 'lucide-react';

const links = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/services', label: 'Services' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/contact', label: 'Contact' },
];

// Warm the matching page chunk on hover/focus so navigation feels instant
// even on slow connections (failures are ignored; the click will retry).
const PREFETCH: Record<string, () => Promise<unknown>> = {
  '/about': () => import('../../pages/public/About'),
  '/services': () => import('../../pages/public/Services'),
  '/portfolio': () => import('../../pages/public/Portfolio'),
  '/contact': () => import('../../pages/public/Contact'),
};
const prefetch = (to: string) => () => { PREFETCH[to]?.().catch(() => {}); };

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [fontScale, setFontScale] = useState<number>(() => storedFontScale());
  const location = useLocation();
  const { data } = useCms();
  const s = data.settings;

  const active = (to: string) => to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  // Lock body scroll + close on route change / Escape while drawer is open
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    if (open) document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); };
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const svc = data.services.filter(x => x.is_published && (x.title.toLowerCase().includes(q) || x.description.toLowerCase().includes(q)))
      .map(x => ({ label: x.title, to: `/services/${x.slug}`, kind: 'Service' }));
    const prj = data.projects.filter(x => x.is_published && (x.title.toLowerCase().includes(q) || x.description.toLowerCase().includes(q)))
      .map(x => ({ label: x.title, to: `/portfolio/${x.slug}`, kind: 'Project' }));
    return [...svc, ...prj].slice(0, 6);
  }, [query, data.services, data.projects]);

  const changeFont = (v: number) => setFontScale(applyFontScale(v));

  const socials = [
    { href: s.facebook_url, label: 'Facebook', Icon: Facebook },
    { href: s.instagram_url, label: 'Instagram', Icon: Instagram },
    { href: s.twitter_url, label: 'Twitter / X', Icon: Twitter },
    { href: s.linkedin_url, label: 'LinkedIn', Icon: Linkedin },
  ].filter(x => x.href && x.href !== '#');

  const bottomItems = [
    { to: '/', label: 'Home', Icon: Home },
    { to: '/services', label: 'Services', Icon: Briefcase },
    { to: '/portfolio', label: 'Portfolio', Icon: FolderKanban },
    { to: '/contact', label: 'Contact', Icon: Headset },
  ];

  return (
    <>
      <header className="sticky top-0 z-50">
        {/* Slim info bar (desktop) */}
        <div className="hidden bg-navy text-slate-200 md:block">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5 text-xs sm:px-6 lg:px-8">
            <div className="flex items-center gap-5">
              {s.phone && <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="flex items-center gap-1.5 hover:text-white"><Phone className="h-3.5 w-3.5 text-brand-300" /> {s.phone}</a>}
              {s.email && <a href={`mailto:${s.email}`} className="flex items-center gap-1.5 hover:text-white"><Mail className="h-3.5 w-3.5 text-brand-300" /> {s.email}</a>}
              <span className="hidden text-slate-400 lg:inline">{s.location}</span>
            </div>
            {socials.length > 0 && (
              <div className="flex items-center gap-3">
                {socials.map(({ href, label, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="hover:text-brand-300"><Icon className="h-3.5 w-3.5" /></a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Logo />
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
              {links.map(l => (
                <NavLink key={l.to} to={l.to} end={l.to === '/'} onMouseEnter={prefetch(l.to)} onFocus={prefetch(l.to)}
                  className={({ isActive }) => `rounded-md px-3.5 py-2 text-sm font-semibold transition ${isActive || active(l.to) ? 'text-brand-600' : 'text-navy hover:text-brand-600'}`}>
                  {l.label}
                </NavLink>
              ))}
            </nav>
            <div className="hidden items-center gap-3 lg:flex">
              {s.phone && (
                <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="hidden items-center gap-1.5 text-sm font-semibold text-navy hover:text-brand-600 xl:flex">
                  <Phone className="h-4 w-4 text-brand-500" /> {s.phone}
                </a>
              )}
              <Link to="/contact" className="btn-accent">
                Get a Quote <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <button className="rounded-lg p-2 text-navy hover:bg-mist lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/97 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,42,68,0.08)] backdrop-blur lg:hidden" aria-label="Mobile navigation">
        {bottomItems.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} onMouseEnter={prefetch(to)}
            className={({ isActive }) => `flex flex-col items-center gap-0.5 px-1 py-2 text-[11px] font-semibold transition ${isActive || active(to) ? 'text-brand-600' : 'text-slate-500'}`}>
            {({ isActive }) => (
              <>
                <span className={`flex h-7 w-12 items-center justify-center rounded-full transition ${isActive || active(to) ? 'bg-brand-50 text-brand-600' : ''}`}>
                  <Icon className="h-5 w-5" />
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
        <button onClick={() => setOpen(true)} aria-expanded={open}
          className="flex flex-col items-center gap-0.5 px-1 py-2 text-[11px] font-semibold text-slate-500">
          <span className="flex h-7 w-12 items-center justify-center rounded-full"><Menu className="h-5 w-5" /></span>
          More
        </button>
      </nav>

      {/* Right-side sliding drawer */}
      {open && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="animate-fade-in absolute inset-0 bg-navy/60" onClick={() => setOpen(false)} />
          <aside className="animate-slide-in-right absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col bg-mist shadow-lift">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
              <Logo compact />
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-2 text-navy hover:bg-mist">
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {/* Search */}
              <div className="rounded-2xl border border-slate-200 bg-white p-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={query} onChange={e => setQuery(e.target.value)}
                    className="input rounded-full py-2.5 pl-9" placeholder="Search services or projects…"
                    aria-label="Search services or projects"
                  />
                </div>
                {query.trim().length >= 2 && (
                  <ul className="mt-2 divide-y divide-slate-100">
                    {results.length === 0 && <li className="px-2 py-2.5 text-sm text-slate-500">No matches found.</li>}
                    {results.map(r => (
                      <li key={r.to}>
                        <Link to={r.to} onClick={() => setOpen(false)} className="flex items-center justify-between gap-2 rounded-lg px-2 py-2.5 text-sm font-semibold text-navy hover:bg-brand-50">
                          <span className="truncate">{r.label}</span>
                          <span className="badge shrink-0 bg-brand-50 text-brand-700">{r.kind}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Menu cards */}
              <nav className="space-y-3" aria-label="Mobile menu">
                {links.map(l => (
                  <NavLink key={l.to} to={l.to} end={l.to === '/'} onMouseEnter={prefetch(l.to)}
                    className={({ isActive }) => `block rounded-2xl border px-5 py-4 text-[16px] font-bold transition ${isActive ? 'border-brand-300 bg-brand-50 text-brand-700 shadow-sm' : 'border-slate-200 bg-white text-navy hover:border-brand-300'}`}>
                    {l.label}
                  </NavLink>
                ))}
                <Link to="/admin/login" onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-[16px] font-bold text-navy transition hover:border-brand-300">
                  <UserRound className="h-5 w-5 text-brand-500" /> Admin Login
                </Link>
                <Link to="/contact" onClick={() => setOpen(false)} className="btn-accent block rounded-2xl py-4 text-center text-[16px]">
                  Get a Quote
                </Link>
              </nav>

              {/* Font size */}
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Font size: {fontScale}%</span>
                  <button onClick={() => changeFont(100)} className="text-sm font-semibold text-brand-600 hover:text-brand-700">Reset</button>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <button onClick={() => changeFont(fontScale - 5)} aria-label="Decrease font size" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-mist text-navy hover:bg-brand-50"><Minus className="h-4 w-4" /></button>
                  <input type="range" min={85} max={125} step={5} value={fontScale}
                    onChange={e => changeFont(Number(e.target.value))}
                    aria-label="Font size" className="w-full accent-brand-500" />
                  <button onClick={() => changeFont(fontScale + 5)} aria-label="Increase font size" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-mist text-navy hover:bg-brand-50"><Plus className="h-4 w-4" /></button>
                </div>
              </div>

              {/* Quick contact */}
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
                {s.phone && <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="flex items-center gap-2 text-sm font-bold text-navy"><Phone className="h-4 w-4 text-brand-500" /> {s.phone}</a>}
                {s.email && <a href={`mailto:${s.email}`} className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-600"><Mail className="h-4 w-4 text-brand-500" /> {s.email}</a>}
                {s.whatsapp && (
                  <a href={whatsappLink(s.whatsapp, `Hello ${s.company_name}, I would like to make an enquiry.`)} target="_blank" rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-green-700">
                    <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
                  </a>
                )}
                {socials.length > 0 && (
                  <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
                    {socials.map(({ href, label, Icon }) => (
                      <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                        <Icon className="h-4 w-4" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
