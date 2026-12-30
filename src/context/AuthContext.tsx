import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Profile } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useCms } from './CmsContext';

interface AuthContextValue {
  user: Profile | null;
  loading: boolean;
  backend: 'supabase' | 'local';
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  isSuperAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const LS_USER = 'lfd_local_admin';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data } = useCms();
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  // Supabase mode: restore session + load profile (role comes from profiles table, never user metadata)
  useEffect(() => {
    if (!supabase) {
      // Local session restore exists in DEV builds only (see login()).
      if (import.meta.env.DEV) {
        try {
          const raw = localStorage.getItem(LS_USER);
          if (raw) setUser(JSON.parse(raw));
        } catch { /* ignore */ }
      }
      return;
    }
    let mounted = true;
    const resolve = async () => {
      const { data: sessionData } = await supabase!.auth.getSession();
      const u = sessionData.session?.user;
      if (u && mounted) {
        const { data: profile } = await supabase!.from('profiles').select('*').eq('id', u.id).single();
        if (profile && profile.is_active !== false) setUser(profile as Profile);
        else if (!profile) setUser(null);
      }
      if (mounted) setLoading(false);
    };
    resolve();
    const { data: sub } = supabase.auth.onAuthStateChange(() => { resolve(); });
    return () => { mounted = false; sub.subscription.unsubscribe(); };
  }, []);

  // Keep local-mode user in sync with profile edits (role/status changes)
  useEffect(() => {
    if (supabase || !user) return;
    const fresh = data.profiles.find(p => p.id === user.id);
    if (fresh) {
      if (!fresh.is_active) { setUser(null); localStorage.removeItem(LS_USER); }
      else if (fresh.role !== user.role || fresh.full_name !== user.full_name) setUser({ ...fresh, password: undefined });
    }
  }, [data.profiles, user]);

  const login = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (supabase) {
      const { data: authData, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error || !authData.user) return { ok: false, error: error?.message ?? 'Login failed. Check your email and password.' };
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', authData.user.id).single();
      if (!profile) { await supabase.auth.signOut(); return { ok: false, error: 'No administrator profile is linked to this account. Contact the Super Admin.' }; }
      if (profile.is_active === false) { await supabase.auth.signOut(); return { ok: false, error: 'This administrator account is inactive. Contact the Super Admin.' }; }
      setUser(profile as Profile);
      return { ok: true };
    }
    // Local-demo mode: DEV builds only, and only when Supabase is not configured.
    // Production builds fail closed, a missing env config can never expose a demo login.
    if (!import.meta.env.DEV) {
      return { ok: false, error: 'Administrator sign-in is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see README).' };
    }
    const profile = data.profiles.find(p => p.email.toLowerCase() === cleanEmail);
    if (!profile || profile.password !== password) return { ok: false, error: 'Invalid email or password.' };
    if (!profile.is_active) return { ok: false, error: 'This administrator account is inactive. Contact the Super Admin.' };
    const safe = { ...profile, password: undefined };
    setUser(safe);
    try { localStorage.setItem(LS_USER, JSON.stringify(safe)); } catch { /* ignore */ }
    return { ok: true };
  }, [data.profiles]);

  const logout = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    try { localStorage.removeItem(LS_USER); } catch { /* ignore */ }
    setUser(null);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/admin/login` });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }
    return { ok: false, error: 'Password reset requires Supabase Auth. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first (see README).' };
  }, []);

  const value: AuthContextValue = {
    user, loading, backend: supabase ? 'supabase' : 'local',
    login, logout, requestPasswordReset, isSuperAdmin: user?.role === 'super_admin',
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
