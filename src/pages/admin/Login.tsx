import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff, AlertTriangle, ArrowLeft, KeyRound, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCms } from '../../context/CmsContext';
import { isSupabaseConfigured } from '../../lib/supabase';

export default function Login() {
  const { login, requestPasswordReset, user } = useAuth();
  const { data } = useCms();
  const brand = data.settings;
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from || '/admin';

  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [fails, setFails] = useState(0);
  const [lockSecs, setLockSecs] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) navigate(from, { replace: true });
  }, [user, from, navigate]);

  useEffect(() => { emailRef.current?.focus(); }, [mode]);

  // Failed-attempt lockout countdown (Supabase Auth also rate-limits server-side)
  useEffect(() => {
    if (lockSecs <= 0) return;
    const t = window.setTimeout(() => setLockSecs(s => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [lockSecs]);

  if (user) return null;

  const locked = lockSecs > 0;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (locked || busy) return;
    if (!email.trim() || !password) { setError('Enter your email and password.'); return; }
    setError('');
    setBusy(true);
    const res = await login(email, password);
    setBusy(false);
    if (res.ok) {
      navigate(from, { replace: true });
    } else {
      setError(res.error || 'Login failed.');
      const next = fails + 1;
      setFails(next);
      if (next >= 3) setLockSecs(Math.min(5 * (next - 2), 30));
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await requestPasswordReset(email);
    setBusy(false);
    if (res.ok) setResetSent(true);
    else setError(res.error || 'Could not send reset email.');
  }

  const checkCaps = (e: React.KeyboardEvent) => {
    try { setCapsOn(e.getModifierState?.('CapsLock') ?? false); } catch { /* unsupported */ }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-mist px-4 py-10">
      <div className="w-full max-w-[420px]">
        {/* Brand */}
        <div className="mb-7 text-center">
          {brand.logo_url ? (
            <img src={brand.logo_url} alt={brand.company_name} className="mx-auto h-24 w-auto max-w-[260px] object-contain" />
          ) : (
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-navy text-white shadow-card">
              <ShieldCheck className="h-9 w-9" />
            </span>
          )}
          <h1 className="mt-4 text-[26px] font-extrabold tracking-tight text-navy">{brand.company_name}</h1>
          <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Administrator Login</p>
        </div>

        <div className="card p-6 shadow-lift sm:p-8">
          {mode === 'login' ? (
            <>
              <h2 className="text-lg font-extrabold text-navy">Sign in</h2>

              {error && (
                <div className="mt-4 flex gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5" role="alert">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <p className="text-sm font-medium text-red-700">{error}</p>
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-5 space-y-4" noValidate>
                <div>
                  <label htmlFor="email" className="label">Email</label>
                  <input
                    id="email" ref={emailRef} type="email" autoComplete="username" spellCheck={false}
                    className="input py-2.5" value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com" required
                  />
                </div>

                <div>
                  <label htmlFor="password" className="label">Password</label>
                  <div className="relative">
                    <input
                      id="password" type={showPw ? 'text' : 'password'} autoComplete="current-password" spellCheck={false}
                      className="input py-2.5 pr-11" value={password}
                      onChange={e => setPassword(e.target.value)}
                      onKeyUp={checkCaps} onKeyDown={checkCaps}
                      placeholder="Your password" required
                    />
                    <button
                      type="button" tabIndex={-1} onClick={() => setShowPw(v => !v)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition hover:text-navy"
                    >
                      {showPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  {capsOn && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-amber-700" role="status">
                      <AlertTriangle className="h-3.5 w-3.5" /> Caps Lock is on
                    </p>
                  )}
                </div>

                <button type="submit" disabled={busy || locked} className="btn-primary w-full py-3 text-[15px]">
                  {busy ? 'Signing in…' : locked ? `Try again in ${lockSecs}s` : <>Sign In <ArrowRight className="h-4 w-4" /></>}
                </button>
              </form>

              <div className="mt-4 text-right">
                <button type="button" onClick={() => { setMode('reset'); setError(''); setResetSent(false); }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700">
                  <KeyRound className="h-4 w-4" /> Forgot password?
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-lg font-extrabold text-navy">Reset password</h2>
              <p className="mt-1 text-sm text-slate-500">We'll email you a secure reset link.</p>

              {error && (
                <div className="mt-4 flex gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5" role="alert">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <p className="text-sm font-medium text-red-700">{error}</p>
                </div>
              )}
              {resetSent ? (
                <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800" role="status">
                  If an administrator account exists for that email, a reset link is on its way. Check your inbox and spam folder.
                </div>
              ) : (
                <form onSubmit={handleReset} className="mt-5 space-y-4">
                  <div>
                    <label htmlFor="reset-email" className="label">Email</label>
                    <input id="reset-email" ref={emailRef} type="email" autoComplete="username" spellCheck={false}
                      className="input py-2.5" value={email} onChange={e => setEmail(e.target.value)}
                      placeholder="you@example.com" required />
                  </div>
                  <button type="submit" disabled={busy || !email.trim()} className="btn-primary w-full py-3 text-[15px]">
                    {busy ? 'Sending…' : 'Send Reset Link'}
                  </button>
                </form>
              )}
              <button type="button" onClick={() => { setMode('login'); setError(''); }}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700">
                <ArrowLeft className="h-4 w-4" /> Back to sign in
              </button>
            </>
          )}
        </div>

        {!isSupabaseConfigured && import.meta.env.DEV && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <p className="font-bold">Local demo mode</p>
            <p className="mt-1 leading-relaxed">
              Supabase is not configured yet. Demo login: <strong>admin@lfdtechnologies.com</strong> / <strong>Admin@LFD2026</strong> (dev builds only).
            </p>
          </div>
        )}

        <p className="mt-6 text-center">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700">
            <ArrowLeft className="h-4 w-4" /> Back to website
          </Link>
        </p>
      </div>
    </div>
  );
}
