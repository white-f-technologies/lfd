import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Phone, Mail, MapPin, MessageCircle, Send, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { createId } from '../../lib/seed';
import { supabase } from '../../lib/supabase';
import { whatsappLink } from '../../lib/utils';
import type { ContactEnquiry } from '../../types';

export default function Contact() {
  const { data, update } = useCms();
  const s = data.settings;
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '',
    service_interested: params.get('service') || '',
    subject: params.get('subject') || '', message: '',
  });
  const mountedAt = useRef(Date.now()); // anti-spam: time-trap (see submit)
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const publishedServices = data.services.filter(x => x.is_published);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const clearForm = () => {
    setForm({ full_name: '', email: '', phone: '', service_interested: '', subject: '', message: '' });
    setErrors({});
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSuccess(false);
    // Anti-spam time-trap: automated bots submit within a second of page load;
    // a human filling this form cannot. (A visible/hidden honeypot field was
    // removed, browser autofill tripped it and blocked real enquiries.)
    // Trapped submissions still clear the form and show success.
    if (Date.now() - mountedAt.current < 1200) { clearForm(); setSuccess(true); return; }
    const errs: Record<string, string> = {};
    if (!form.full_name.trim()) errs.full_name = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Please enter a valid email address.';
    if (!form.phone.trim()) errs.phone = 'Please enter your phone number.';
    if (!form.subject.trim()) errs.subject = 'Please enter a subject.';
    if (form.message.trim().length < 10) errs.message = 'Please write a message of at least 10 characters.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setSubmitError('');
    const enquiry: ContactEnquiry = {
      // Real UUID so the row the admin later updates is the same row the DB stored.
      id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : createId('enq'),
      full_name: form.full_name.trim(), email: form.email.trim(), phone: form.phone.trim(),
      service_interested: form.service_interested, subject: form.subject.trim(), message: form.message.trim(),
      status: 'New', admin_notes: '', created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    };

    try {
      if (supabase) {
        const { error } = await supabase.from('contact_enquiries').insert({
          id: enquiry.id,
          full_name: enquiry.full_name, email: enquiry.email, phone: enquiry.phone,
          service_interested: enquiry.service_interested || null, subject: enquiry.subject,
          message: enquiry.message, status: 'New',
        });
        if (error) throw new Error(error.message);
      }
      await update(draft => ({ ...draft, enquiries: [enquiry, ...draft.enquiries] }));
      clearForm(); // always clear the form on success
      setSuccess(true);
      // Notify any open admin tab in this browser instantly (counts refresh).
      try { localStorage.setItem('lfd_enquiry_ping', String(Date.now())); } catch { /* ignore */ }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong. Please try again or contact us by phone/WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  }

  const fieldError = (k: string) => errors[k]
    ? <p className="mt-1 text-xs font-medium text-red-600" role="alert">{errors[k]}</p> : null;

  const contactCards = [
    { Icon: Phone, title: 'Phone', value: s.phone, href: s.phone ? `tel:${s.phone.replace(/\s/g, '')}` : undefined, note: s.phone2 ? `Also: ${s.phone2}` : 'Mon–Sat, during working hours' },
    { Icon: Mail, title: 'Email', value: s.email, href: s.email ? `mailto:${s.email}` : undefined, note: 'We reply within working days' },
    { Icon: MessageCircle, title: 'WhatsApp', value: s.whatsapp ? `+${s.whatsapp.replace(/^\+/, '')}` : '', href: s.whatsapp ? whatsappLink(s.whatsapp, `Hello ${s.company_name}, I would like to make an enquiry.`) : undefined, note: 'Fastest response' },
    { Icon: MapPin, title: 'Location', value: s.location, href: undefined, note: s.address_note },
  ].filter(c => c.value);

  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-accent-400">Get In Touch</span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Contact Us</h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-300">
            Tell us about your project or question.
          </p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {contactCards.map(({ Icon, title, value, href, note }) => {
              const inner = (
                <>
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-500/10 text-brand-600"><Icon className="h-5 w-5" /></span>
                  <span>
                    <span className="block text-xs font-bold uppercase tracking-wide text-slate-500">{title}</span>
                    <span className="block text-sm font-bold text-navy">{value}</span>
                    <span className="block text-xs text-slate-500">{note}</span>
                  </span>
                </>
              );
              const cls = 'card flex items-center gap-3.5 p-5 transition hover:shadow-lift';
              return href ? (
                <a key={title} href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={cls}>{inner}</a>
              ) : (
                <div key={title} className={cls}>{inner}</div>
              );
            })}
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_420px]">
            <div className="card p-6 sm:p-8">
              <h2 className="text-xl font-extrabold text-navy">Send an Enquiry</h2>

              {success && (
                <div className="mt-6 flex gap-3 rounded-lg border border-green-200 bg-green-50 p-4" role="status">
                  <CheckCircle2 className="h-6 w-6 shrink-0 text-green-600" />
                  <div>
                    <p className="text-sm font-bold text-green-800">Thank you, your enquiry has been sent successfully.</p>
                    <p className="mt-0.5 text-sm text-green-700">We'll reply shortly.</p>
                  </div>
                </div>
              )}
              {submitError && (
                <div className="mt-6 flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4" role="alert">
                  <AlertTriangle className="h-6 w-6 shrink-0 text-red-600" />
                  <p className="text-sm font-medium text-red-700">{submitError}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="full_name" className="label">Full Name *</label>
                    <input id="full_name" className="input" maxLength={100} value={form.full_name} onChange={set('full_name')} placeholder="Your full name" autoComplete="name" />
                    {fieldError('full_name')}
                  </div>
                  <div>
                    <label htmlFor="phone" className="label">Phone Number *</label>
                    <input id="phone" className="input" maxLength={30} value={form.phone} onChange={set('phone')} placeholder="+256 ..." type="tel" autoComplete="tel" />
                    {fieldError('phone')}
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="email" className="label">Email Address *</label>
                    <input id="email" className="input" maxLength={254} value={form.email} onChange={set('email')} placeholder="you@example.com" type="email" autoComplete="email" />
                    {fieldError('email')}
                  </div>
                  <div>
                    <label htmlFor="service_interested" className="label">Service Interested In</label>
                    <select id="service_interested" className="input" value={form.service_interested} onChange={set('service_interested')}>
                      <option value="">Select a service (optional)</option>
                      {publishedServices.map(svc => <option key={svc.id} value={svc.title}>{svc.title}</option>)}
                      <option value="Other / General Enquiry">Other / General Enquiry</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="subject" className="label">Subject *</label>
                  <input id="subject" className="input" maxLength={200} value={form.subject} onChange={set('subject')} placeholder="e.g. Quote request, website for my business" />
                  {fieldError('subject')}
                </div>
                <div>
                  <label htmlFor="message" className="label">Message *</label>
                  <textarea id="message" className="input min-h-[140px]" maxLength={5000} value={form.message} onChange={set('message')} placeholder="Tell us about your project or question…" />
                  {fieldError('message')}
                </div>
                <button type="submit" disabled={submitting} className="btn-accent px-6 py-3 text-[15px]">
                  {submitting ? 'Sending…' : <>Send Enquiry <Send className="h-4 w-4" /></>}
                </button>
                <p className="text-xs text-slate-400">Your details stay private.</p>
              </form>
            </div>

            <div className="space-y-6">
              <div className="card overflow-hidden">
                <div className="border-b border-slate-100 px-6 py-4">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Find Us</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-navy"><MapPin className="h-4 w-4 text-brand-500" /> {s.location}</p>
                </div>
                {s.maps_embed_url ? (
                  <iframe title="LFD Technologies location map" src={s.maps_embed_url} className="h-72 w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
                ) : (
                  <div className="flex h-72 flex-col items-center justify-center gap-2 bg-mist px-6 text-center">
                    <MapPin className="h-10 w-10 text-brand-300" />
                    <p className="text-sm font-semibold text-navy">{s.location}</p>
                    <p className="text-xs text-slate-500">Map coming soon.</p>
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.location)}`} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm mt-2">Open in Google Maps</a>
                  </div>
                )}
              </div>
              <div className="card bg-navy p-6 text-white">
                <h2 className="text-base font-bold">Chat on WhatsApp</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">Fastest way to reach us.</p>
                {s.whatsapp && (
                  <a href={whatsappLink(s.whatsapp, 'Hello LFD Technologies, I would like to make an enquiry.')} target="_blank" rel="noopener noreferrer" className="btn-accent mt-4 w-full">
                    <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
