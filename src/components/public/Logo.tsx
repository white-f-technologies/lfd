import { Link } from 'react-router-dom';
import { useCms } from '../../context/CmsContext';

export default function Logo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  const { data } = useCms();
  const s = data.settings;
  const nameParts = (s.company_name || 'LFD Technologies').trim().split(/\s+/);
  const firstWord = nameParts[0] || 'LFD';
  const rest = nameParts.slice(1).join(' ') || 'Technologies';
  return (
    <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label={`${s.company_name}, home`}>
      {s.logo_url ? (
        <img src={s.logo_url} alt={s.company_name} className={compact ? 'h-9 w-auto max-w-[160px] object-contain' : 'h-11 w-auto max-w-[200px] object-contain'} />
      ) : (
        <>
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500 text-white shadow-sm">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 20V9l8-5 8 5v11" /><path d="M9 20v-6h6v6" /><path d="M12 4v3" />
            </svg>
          </span>
          <span className="leading-tight">
            <span className={`block text-[17px] font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy'}`}>
              {firstWord} <span className="text-brand-500">{rest}</span>
            </span>
            {!compact && <span className={`block text-[10px] font-medium uppercase tracking-widest ${light ? 'text-slate-300' : 'text-slate-500'}`}>{s.tagline || s.location}</span>}
          </span>
        </>
      )}
    </Link>
  );
}
