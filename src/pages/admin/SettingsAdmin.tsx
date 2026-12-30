import { useState } from 'react';
import { Save, ShieldCheck } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { useAuth } from '../../context/AuthContext';
import { AdminPageHeader, Field, ImageUploader, useToast, Toast } from '../../components/admin/ui';
import { supabase } from '../../lib/supabase';
import type { SiteSettings } from '../../types';

export default function SettingsAdmin() {
  const { data, update } = useCms();
  const { user, isSuperAdmin } = useAuth();
  const { toast, show } = useToast();
  const [draft, setDraft] = useState<SiteSettings>(data.settings);
  const [saving, setSaving] = useState(false);

  const patch = (p: Partial<SiteSettings>) => setDraft(d => ({ ...d, ...p }));
  const locked = !isSuperAdmin;

  async function save() {
    setSaving(true);
    await update(d => ({ ...d, settings: draft }),
      { action: 'Updated website settings', entity_type: 'site_settings', entity_id: 'settings', admin_id: user?.id, admin_name: user?.full_name });
    if (supabase) {
      const rows = Object.entries(draft).map(([setting_key, value]) => ({
        setting_key, setting_value: String(value ?? ''), updated_by: user?.id ?? null,
      }));
      const { error } = await supabase.from('site_settings').upsert(rows, { onConflict: 'setting_key' });
      if (error) { setSaving(false); show('error', `Could not save to the database: ${error.message}`); return; }
    }
    setSaving(false);
    show('success', 'Settings saved.');
  }

  const text = (key: keyof SiteSettings, label: string, placeholder?: string, hint?: string, type = 'text') => (
    <Field label={label} hint={hint}>
      <input type={type} className="input" value={draft[key]} disabled={locked} onChange={e => patch({ [key]: e.target.value } as Partial<SiteSettings>)} placeholder={placeholder} />
    </Field>
  );

  return (
    <>
      <AdminPageHeader title="Website Settings" description="Company, contact, social and SEO settings."
        action={<button onClick={save} disabled={saving || locked} className="btn-primary"><Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save Settings'}</button>} />
      <Toast toast={toast} />

      {locked && (
        <div className="mb-5 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4" role="note">
          <ShieldCheck className="h-5 w-5 shrink-0 text-amber-600" />
          <p className="text-sm leading-relaxed text-amber-800">
            <strong>Content Manager:</strong> core settings are Super Admin only.
          </p>
        </div>
      )}

      <div className="space-y-6">
        <section className="card p-5 sm:p-6" aria-label="Company identity">
          <h2 className="text-base font-extrabold text-navy">Company Identity</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {text('company_name', 'Company Name')}
            {text('tagline', 'Tagline')}
            <div className="sm:col-span-2">
              <Field label="Company Description" hint="Shown in the hero and footer areas unless overridden per-page.">
                <textarea className="input min-h-[90px]" disabled={locked} value={draft.description} onChange={e => patch({ description: e.target.value })} />
              </Field>
            </div>
            {text('location', 'Company Location')}
            {text('address_note', 'Address Note (shown under location)')}
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <ImageUploader label="Company Logo" bucket="site-assets" value={draft.logo_url} onChange={url => patch({ logo_url: url })} hint="Transparent PNG recommended" />
            <ImageUploader label="Favicon (optional)" bucket="site-assets" value={draft.favicon_url} onChange={url => patch({ favicon_url: url })} hint="Leave empty to use the company logo as the favicon" />
          </div>
          {!locked && <p className="mt-2 text-xs text-slate-400">Leave the logo empty to use the built-in LFD placeholder logo.</p>}
        </section>

        <section className="card p-5 sm:p-6" aria-label="Contact details">
          <h2 className="text-base font-extrabold text-navy">Contact Details</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {text('phone', 'Primary Phone')}
            {text('phone2', 'Secondary Phone (optional)')}
            {text('whatsapp', 'WhatsApp Number', '2567XXXXXXXX', 'International format, digits only e.g. 256712345678')}
            {text('email', 'Email Address', 'info@lfdtechnologies.com', undefined, 'email')}
          </div>
          <div className="mt-5 grid gap-5">
            <Field label="Google Maps Embed URL (optional)" hint="Paste the src URL from Google Maps → Share → Embed a map. Leave blank for the Open-in-Google-Maps placeholder.">
              <input className="input" disabled={locked} value={draft.maps_embed_url} onChange={e => patch({ maps_embed_url: e.target.value })} placeholder="https://www.google.com/maps?q=Kasese+Uganda&output=embed" />
            </Field>
          </div>
        </section>

        <section className="card p-5 sm:p-6" aria-label="Social media">
          <h2 className="text-base font-extrabold text-navy">Social Media Links</h2>
          <p className="mt-1 text-sm text-slate-500">Full URLs. Leave blank to hide that icon in the footer.</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {text('facebook_url', 'Facebook URL')}
            {text('instagram_url', 'Instagram URL')}
            {text('twitter_url', 'Twitter / X URL')}
            {text('linkedin_url', 'LinkedIn URL')}
            {text('youtube_url', 'YouTube URL')}
          </div>
        </section>

        <section className="card p-5 sm:p-6" aria-label="Website imagery">
          <h2 className="text-base font-extrabold text-navy">Website Imagery</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <ImageUploader label="Homepage Hero Image" bucket="site-assets" value={draft.hero_image_url} onChange={url => patch({ hero_image_url: url })} />
            <ImageUploader label="About Page Image" bucket="site-assets" value={draft.about_image_url} onChange={url => patch({ about_image_url: url })} />
          </div>
        </section>

        <section className="card p-5 sm:p-6" aria-label="SEO and footer">
          <h2 className="text-base font-extrabold text-navy">SEO & Footer</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {text('seo_title', 'Default SEO Title')}
            <Field label="Footer Short Text" hint="Shown in the footer under the company name.">
              <textarea className="input min-h-[80px]" disabled={locked} value={draft.footer_text} onChange={e => patch({ footer_text: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Default SEO Description">
                <textarea className="input min-h-[80px]" disabled={locked} value={draft.seo_description} onChange={e => patch({ seo_description: e.target.value })} />
              </Field>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
