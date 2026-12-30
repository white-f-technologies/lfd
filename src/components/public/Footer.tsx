import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Facebook, Instagram, Twitter, Linkedin, Youtube, MessageCircle, ChevronRight } from 'lucide-react';
import Logo from './Logo';
import { useCms } from '../../context/CmsContext';
import { whatsappLink } from '../../lib/utils';

export default function Footer() {
  const { data } = useCms();
  const s = data.settings;
  const year = new Date().getFullYear();
  const publishedServices = data.services.filter(x => x.is_published).slice(0, 6);

  const socials = [
    { href: s.facebook_url, label: 'Facebook', Icon: Facebook },
    { href: s.instagram_url, label: 'Instagram', Icon: Instagram },
    { href: s.twitter_url, label: 'Twitter / X', Icon: Twitter },
    { href: s.linkedin_url, label: 'LinkedIn', Icon: Linkedin },
    { href: s.youtube_url, label: 'YouTube', Icon: Youtube },
  ].filter(x => x.href && x.href !== '#');

  return (
    <footer className="bg-navy text-slate-200">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="[&_span]:!text-white"><Logo light /></div>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">{s.footer_text || s.description}</p>
          {socials.length > 0 && (
            <div className="mt-5 flex gap-2">
              {socials.map(({ href, label, Icon }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-brand-500">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          )}
        </div>

        <nav aria-label="Quick links">
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Quick Links</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[
              ['/', 'Home'], ['/about', 'About Us'], ['/services', 'Our Services'],
              ['/portfolio', 'Portfolio'], ['/contact', 'Contact Us'], ['/admin/login', 'Admin Login'],
            ].map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="inline-flex items-center gap-1 text-slate-300 transition hover:text-brand-300">
                  <ChevronRight className="h-3.5 w-3.5 text-accent-400" /> {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Services">
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Our Services</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {publishedServices.map(svc => (
              <li key={svc.id}>
                <Link to={`/services/${svc.slug}`} className="inline-flex items-center gap-1 text-slate-300 transition hover:text-brand-300">
                  <ChevronRight className="h-3.5 w-3.5 text-accent-400" /> {svc.title}
                </Link>
              </li>
            ))}
            {publishedServices.length === 0 && <li className="text-slate-400">Services coming soon.</li>}
          </ul>
        </nav>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Contact Us</h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-300">
            <li className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> {s.location}</li>
            {s.phone && <li><a href={`tel:${s.phone.replace(/\s/g, '')}`} className="flex gap-2.5 hover:text-brand-300"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> {s.phone}</a></li>}
            {s.phone2 && <li><a href={`tel:${s.phone2.replace(/\s/g, '')}`} className="flex gap-2.5 hover:text-brand-300"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> {s.phone2}</a></li>}
            {s.email && <li><a href={`mailto:${s.email}`} className="flex gap-2.5 hover:text-brand-300"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> {s.email}</a></li>}
            {s.whatsapp && (
              <li>
                <a href={whatsappLink(s.whatsapp, `Hello ${s.company_name}, I would like to make an enquiry.`)} target="_blank" rel="noopener noreferrer" className="flex gap-2.5 hover:text-brand-300">
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> Chat on WhatsApp
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs text-slate-400 sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <p>© {year} {s.company_name}. All rights reserved.</p>
          <p>{s.location} · Technology, Creativity and Digital Solutions</p>
        </div>
      </div>
    </footer>
  );
}
