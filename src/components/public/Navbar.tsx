import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Phone, ArrowRight } from 'lucide-react';
import Logo from './Logo';
import { useCms } from '../../context/CmsContext';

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
  const location = useLocation();
  const { data } = useCms();
  const s = data.settings;

  const active = (to: string) => to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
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
        <button className="rounded-lg p-2 text-navy hover:bg-mist lg:hidden" onClick={() => setOpen(v => !v)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {open && (
        <nav className="border-t border-slate-100 bg-white px-4 py-3 lg:hidden" aria-label="Mobile navigation">
          {links.map(l => (
            <NavLink key={l.to} to={l.to} end={l.to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => `block rounded-md px-3 py-2.5 text-[15px] font-semibold ${isActive ? 'bg-brand-50 text-brand-700' : 'text-navy hover:bg-mist'}`}>
              {l.label}
            </NavLink>
          ))}
          <Link to="/contact" onClick={() => setOpen(false)} className="btn-accent mt-3 w-full">
            Get a Quote <ArrowRight className="h-4 w-4" />
          </Link>
          {s.phone && (
            <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="mt-3 flex items-center justify-center gap-2 text-sm font-semibold text-navy">
              <Phone className="h-4 w-4 text-brand-500" /> {s.phone}
            </a>
          )}
        </nav>
      )}
    </header>
  );
}
