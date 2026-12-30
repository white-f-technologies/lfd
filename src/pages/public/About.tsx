import { Link } from 'react-router-dom';
import { ArrowRight, Target, Eye, Award, CheckCircle2 } from 'lucide-react';
import { useCms, sectionOf } from '../../context/CmsContext';
import { SectionHeading } from '../../components/public/cards';
import TeamSection, { publishedTeam } from '../../components/public/TeamSection';

const VALUE_ICONS = [Award, CheckCircle2, Target];

export default function About() {
  const { data } = useCms();
  const s = data.settings;
  const page = data.pages.find(p => p.slug === 'about');
  const mission = sectionOf(data, 'about', 'mission');
  const vision = sectionOf(data, 'about', 'vision');
  const valuesSec = sectionOf(data, 'about', 'values');
  const values = (valuesSec?.content || 'Professionalism|Reliability|Creativity|Customer Focus|Practical Problem-Solving|Integrity')
    .split('|').map(x => x.trim()).filter(Boolean);
  const capabilities = data.services.filter(x => x.is_published).slice(0, 9);
  const teamSec = sectionOf(data, 'about', 'team');
  const teamMembers = publishedTeam(data.teamMembers ?? []);
  const paragraphs = (page?.content || '').split(/\n\n+/).filter(Boolean);

  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-accent-400">About Us</span>
          <h1 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {page?.title?.replace(/^About Us\s*-?\s*/i, '') || 'About'} {s.company_name}
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-300">{s.description}</p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl items-start gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div className="space-y-4">
            {paragraphs.map((p, i) => (
              <p key={i} className="text-[15px] leading-relaxed text-slate-600">{p}</p>
            ))}
            {mission?.is_visible !== false && (
              <div className="card border-l-4 border-l-brand-500 p-5">
                <h2 className="flex items-center gap-2 text-base font-bold text-navy"><Target className="h-5 w-5 text-brand-500" /> {mission?.heading || 'Our Mission'}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{mission?.description}</p>
              </div>
            )}
            {vision?.is_visible !== false && (
              <div className="card border-l-4 border-l-accent-500 p-5">
                <h2 className="flex items-center gap-2 text-base font-bold text-navy"><Eye className="h-5 w-5 text-accent-500" /> {vision?.heading || 'Our Vision'}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{vision?.description}</p>
              </div>
            )}
          </div>
          <div>
            {s.about_image_url ? (
              <img src={s.about_image_url} alt={`About ${s.company_name}`} className="h-72 w-full rounded-2xl object-cover shadow-card lg:h-96" loading="lazy" />
            ) : (
              <div className="flex h-72 items-center justify-center rounded-2xl bg-brand-600 text-center shadow-card lg:h-96" role="img" aria-label={`${s.company_name} brand visual`}>
                <div>
                  <p className="text-4xl font-extrabold text-white">LFD Technologies</p>
                  <p className="mt-2 text-sm font-semibold uppercase tracking-widest text-brand-100">{s.location}</p>
                </div>
              </div>
            )}
            <div className="card mt-6 p-6">
              <h2 className="text-base font-bold text-navy">Why Work With {s.company_name}?</h2>
              <ul className="mt-4 space-y-3">
                {['Practical technology solutions, not one-size-fits-all packages', 'Customer-focused service from first enquiry to aftercare', 'Professional creativity across software, design and media', 'Reliable technical support you can call on', 'Solutions designed around your specific business needs'].map(item => (
                  <li key={item} className="flex gap-2.5 text-sm text-slate-600">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" /> <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {valuesSec?.is_visible !== false && values.length > 0 && (
        <section className="bg-mist">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <SectionHeading title={valuesSec?.heading || 'Our Core Values'} description={valuesSec?.description} />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {values.map((v, i) => {
                const Icon = VALUE_ICONS[i % VALUE_ICONS.length];
                return (
                  <div key={v} className="card flex items-center gap-4 p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-brand-600"><Icon className="h-5 w-5" /></span>
                    <span className="text-[15px] font-bold text-navy">{v}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {teamSec?.is_visible !== false && teamMembers.length > 0 && (
        <section className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <TeamSection members={teamMembers} heading={teamSec?.heading || 'Meet Our Team'} description={teamSec?.description} />
          </div>
        </section>
      )}

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading eyebrow="What We Do" title="Our Capabilities" description="A multipurpose digital services company, software, design, media and IT support under one roof." />
          {capabilities.length ? (
            <div className="mt-10 flex flex-wrap justify-center gap-2.5">
              {capabilities.map(svc => (
                <Link key={svc.id} to={`/services/${svc.slug}`} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy shadow-sm transition hover:border-brand-400 hover:text-brand-700">
                  {svc.title}
                </Link>
              ))}
            </div>
          ) : null}
          <div className="mt-10 text-center">
            <Link to="/contact" className="btn-accent px-6 py-3">Work With Us <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
