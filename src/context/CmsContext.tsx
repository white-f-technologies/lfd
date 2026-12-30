import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ActivityLog, CmsState } from '../types';
import { seedState, createId } from '../lib/seed';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const LS_KEY = 'lfd_cms_v1';

function loadLocal(): CmsState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CmsState;
      if (parsed.services && parsed.projects && parsed.settings) {
        if (!Array.isArray(parsed.heroSlides)) parsed.heroSlides = [];
        if (!Array.isArray(parsed.teamMembers)) parsed.teamMembers = [];
        return parsed;
      }
    }
  } catch { /* ignore */ }
  const seeded = seedState();
  try { localStorage.setItem(LS_KEY, JSON.stringify(seeded)); } catch { /* ignore quota */ }
  return seeded;
}

function saveLocal(state: CmsState) {
  try {
    // In Supabase mode never persist private enquiries to browser storage -
    // they are fetched fresh (admin-only) from the database when needed.
    const toSave = isSupabaseConfigured ? { ...state, enquiries: [] } : state;
    localStorage.setItem(LS_KEY, JSON.stringify(toSave));
  } catch { /* large data URLs may exceed quota; Supabase mode unaffected */ }
}

/** Map our settings object to site_settings rows and back. */
async function fetchFromSupabase(): Promise<CmsState | null> {
  if (!supabase) return null;
  try {
    const [settingsRes, heroRes, pagesRes, sectionsRes, servicesRes, projectsRes, imagesRes, testimonialsRes, profilesRes, teamRes, logsRes] = await Promise.all([
      supabase.from('site_settings').select('*'),
      supabase.from('hero_slides').select('*').order('display_order'),
      supabase.from('pages').select('*'),
      supabase.from('page_sections').select('*').order('display_order'),
      supabase.from('services').select('*').order('display_order'),
      supabase.from('portfolio_projects').select('*').order('display_order'),
      supabase.from('portfolio_images').select('*').order('display_order'),
      supabase.from('testimonials').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at'),
      supabase.from('team_members').select('*').order('display_order'),
      supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(50),
    ]);
    if (settingsRes.error || servicesRes.error || projectsRes.error) return null;
    const fallback = seedState();
    const settings: Record<string, string> = {};
    (settingsRes.data ?? []).forEach((r: any) => { settings[r.setting_key] = String(r.setting_value ?? ''); });
    return {
      ...fallback,
      settings: { ...fallback.settings, ...(settings as any) },
      heroSlides: (heroRes.data?.length ? heroRes.data : fallback.heroSlides) as any,
      teamMembers: (teamRes.data ?? []) as any,
      pages: (pagesRes.data?.length ? pagesRes.data : fallback.pages) as any,
      sections: (sectionsRes.data?.length ? sectionsRes.data : fallback.sections) as any,
      services: (servicesRes.data ?? []) as any,
      projects: (projectsRes.data ?? []) as any,
      projectImages: (imagesRes.data ?? []) as any,
      testimonials: (testimonialsRes.data ?? []) as any,
      profiles: (profilesRes.data?.length ? profilesRes.data : fallback.profiles) as any,
      // Enquiries are loaded on demand in the admin screen (private data);
      // activity logs come from the DB when signed in as an admin (RLS: anon gets []).
      enquiries: fallback.enquiries,
      media: fallback.media,
      logs: (logsRes.data ?? []) as any,
    };
  } catch {
    return null;
  }
}

interface CmsContextValue {
  data: CmsState;
  loading: boolean;
  backend: 'supabase' | 'local';
  update: (mutator: (draft: CmsState) => CmsState, log?: { action: string; entity_type: string; entity_id?: string; admin_id?: string; admin_name?: string }) => Promise<void>;
  reload: () => Promise<void>;
  persistToSupabase: (table: string, row: Record<string, any>) => Promise<string | null>;
  deleteFromSupabase: (table: string, id: string) => Promise<string | null>;
}

const CmsContext = createContext<CmsContextValue | null>(null);

export function CmsProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<CmsState>(() => loadLocal());
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const stateRef = useRef(data);
  stateRef.current = data;

  const reload = useCallback(async () => {
    if (isSupabaseConfigured) {
      const remote = await fetchFromSupabase();
      if (remote) { setData(remote); saveLocal(remote); }
    }
    setLoading(false);
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const persistToSupabase = useCallback(async (table: string, row: Record<string, any>): Promise<string | null> => {
    if (!supabase) return null;
    const clean = Object.fromEntries(Object.entries(row).filter(([k]) => !['admin_name', 'password'].includes(k)));
    const { error } = await supabase.from(table).upsert(clean);
    if (error) { console.warn(`[LFD] Supabase upsert ${table} failed:`, error.message); return error.message; }
    return null;
  }, []);

  const deleteFromSupabase = useCallback(async (table: string, id: string): Promise<string | null> => {
    if (!supabase) return null;
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) { console.warn(`[LFD] Supabase delete ${table} failed:`, error.message); return error.message; }
    return null;
  }, []);

  const update = useCallback(async (
    mutator: (draft: CmsState) => CmsState,
    log?: { action: string; entity_type: string; entity_id?: string; admin_id?: string; admin_name?: string },
  ) => {
    const next = mutator(stateRef.current);
    if (log) {
      const entry: ActivityLog = {
        id: createId('log'), admin_id: log.admin_id ?? 'unknown', admin_name: log.admin_name ?? 'Administrator',
        action: log.action, entity_type: log.entity_type, entity_id: log.entity_id ?? '', created_at: new Date().toISOString(),
      };
      next.logs = [entry, ...next.logs].slice(0, 200);
      if (supabase) {
        void supabase.from('activity_logs').insert({
          admin_id: log.admin_id && log.admin_id !== 'unknown' && log.admin_id.length >= 36 ? log.admin_id : null,
          action: log.action, entity_type: log.entity_type, entity_id: log.entity_id ?? null,
        }).then(({ error }) => { if (error) console.warn('[LFD] activity log:', error.message); });
      }
    }
    setData(next);
    saveLocal(next);
  }, []);

  const value = useMemo<CmsContextValue>(() => ({
    data, loading, backend: isSupabaseConfigured ? 'supabase' : 'local',
    update, reload, persistToSupabase, deleteFromSupabase,
  }), [data, loading, update, reload, persistToSupabase, deleteFromSupabase]);

  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>;
}

export function useCms() {
  const ctx = useContext(CmsContext);
  if (!ctx) throw new Error('useCms must be used within CmsProvider');
  return ctx;
}

export const sectionOf = (data: CmsState, pageSlug: string, key: string) => {
  const page = data.pages.find(p => p.slug === pageSlug);
  if (!page) return undefined;
  return data.sections.find(s => s.page_id === page.id && s.section_key === key);
};
