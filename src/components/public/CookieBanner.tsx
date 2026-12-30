import { useEffect, useState } from 'react';
import { Cookie, X } from 'lucide-react';

const KEY = 'lfd_cookie_consent';

/** Simple consent note, shown once until the visitor accepts or rejects. */
export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) {
        const t = window.setTimeout(() => setVisible(true), 1200);
        return () => window.clearTimeout(t);
      }
    } catch { /* ignore */ }
  }, []);

  if (!visible) return null;

  const choose = (value: 'accepted' | 'rejected') => {
    try { localStorage.setItem(KEY, value); } catch { /* ignore */ }
    setVisible(false);
  };

  return (
    <div className="animate-fade-in fixed inset-x-4 bottom-[84px] z-[45] sm:left-auto sm:right-5 sm:w-[360px] lg:bottom-5" role="region" aria-label="Cookie consent">
      <div className="card p-4 shadow-lift">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-50 text-accent-600">
            <Cookie className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-navy">We use cookies</p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">To improve your experience and remember your preferences.</p>
          </div>
          <button onClick={() => choose('rejected')} aria-label="Dismiss cookie notice" className="rounded-md p-1 text-slate-400 hover:bg-mist hover:text-navy">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 flex gap-2">
          <button onClick={() => choose('rejected')} className="btn-outline btn-sm flex-1">Reject</button>
          <button onClick={() => choose('accepted')} className="btn-primary btn-sm flex-1">Accept</button>
        </div>
      </div>
    </div>
  );
}
