import { Link } from 'react-router-dom';
import { ArrowRight, Phone, CheckCircle2, Quote, MonitorSmartphone, ShieldCheck, HeartHandshake, Lightbulb, Headset, Target, Eye } from 'lucide-react';
import { useCms, sectionOf } from '../../context/CmsContext';
import { ServiceCard, ProjectCard, SectionHeading } from '../../components/public/cards';
import HeroSlider from '../../components/public/HeroSlider';
import Reveal from '../../components/public/Reveal';
import TeamSection, { publishedTeam } from '../../components/public/TeamSection';
import { whatsappLink } from '../../lib/utils';

const WHY_ICONS = [MonitorSmartphone, HeartHandshake, Lightbulb, Headset, ShieldCheck];

export default function Home() {
  const { data } = useCms();
  const s = data.settings;
  const hero = sectionOf(data, 'home', 'hero');
  const svcSec = sectionOf(data, 'home', 'featured_services');
  const aboutSec = sectionOf(data, 'home', 'about_preview');
  const projSec = sectionOf(data, 'home', 'featured_projects');
  const whySec = sectionOf(data, 'home', 'why_choose_us');
  const testSec = sectionOf(data, 'home', 'testimonials');
  const ctaSec = sectionOf(data, 'home', 'cta');
  const teamSec = sectionOf(data, 'home', 'team');
  const mission = sectionOf(data, 'about', 'mission');
  const vision = sectionOf(data, 'about', 'vision');
  const teamMembers = publishedTeam(data.teamMembers ?? []);

  const featuredServices = data.services.filter(x => x.is_published && x.is_featured).slice(0, 6);
  const servicesToShow = featuredServices.length ? featuredServices : data.services.filter(x => x.is_published).slice(0, 6);
  const featuredProjects = data.projects.filter(p => p.is_published && p.is_featured).slice(0, 3);
  const projectsToShow = featuredProjects.length ? featuredProjects : data.projects.filter(p => p.is_published).slice(0, 3);
  const testimonials = data.testimonials.filter(t => t.is_approved && t.is_published).slice(0, 3);
  const whyPoints = (whySec?.content || 'Practical technology solutions|Customer-focused services|Professional creativity|Reliable technical support|Solutions designed around business needs')
    .split('|').map(x => x.trim()).filter(Boolean);
  const heroImage = hero?.image_url || s.hero_image_url;
  const heroSlides = [...(data.heroSlides ?? [])].filter(x => x.is_published).sort((a, b) => a.display_order - b.display_order);

  return (
    <>
      {heroSlides.length ? <HeroSlider slides={heroSlides} /> : (<>
      {/* HERO (fallback when no slides are published) */}
      <section className="relative overflow-hidden bg-navy">
        {heroImage ? (
          <>
            <img src={heroImage} alt="LFD Technologies, technology and digital solutions" className="absolute inset-0 h-full w-full object-cover opacity-40" />
            <div className="absolute inset-0 bg-navy/60" />
          </>
        ) : (
          <div className="absolute inset-0 bg-navy" aria-hidden="true">
            <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/20" />
            <div className="absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-accent-500/10" />
          </div>
        )}
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div>
            <span className="badge bg-white/10 text-brand-100 ring-1 ring-white/20">{s.location}</span>
            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[44px]">
              {hero?.heading || 'Technology, Creativity and Digital Solutions for Your Business.'}
            </h1>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-slate-200">
              {hero?.description || s.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/services" className="btn-accent px-6 py-3 text-[15px]">
                Explore Our Services <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/contact" className="inline-flex items-center justify-center gap-2 rounded-lg bg-white/10 px-6 py-3 text-[15px] font-semibold text-white ring-1 ring-white/40 transition hover:bg-white/20">
                Get in Touch
              </Link>
            </div>
            {s.phone && (
              <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-100 hover:text-white">
                <Phone className="h-4 w-4 text-accent-400" /> Call us: {s.phone}
              </a>
            )}
          </div>
          <div className="hidden lg:block" aria-hidden="true">
            <div className="card overflow-hidden">
              {heroImage ? (
                <img src={heroImage} alt="" className="h-80 w-full object-cover" />
              ) : (
                <div className="grid h-80 grid-cols-2 gap-px bg-slate-100">
                  {['Software Systems', 'Websites', 'Graphics Design', 'IT Support'].map((label, i) => (
                    <div key={label} className={`flex flex-col items-center justify-center gap-2 p-6 text-center ${i % 2 ? 'bg-brand-50' : 'bg-white'}`}>
                      <CheckCircle2 className="h-8 w-8 text-brand-500" />
                      <span className="text-sm font-bold text-navy">{label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      </>)}

      {/* MISSION AND VISION */}
      {(mission?.is_visible !== false || vision?.is_visible !== false) && (
        <section className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
            <div className="grid gap-5 md:grid-cols-2">
              {mission?.is_visible !== false && (
                <div className="card border-l-4 border-l-brand-500 p-6">
                  <h2 className="flex items-center gap-3 text-xl font-extrabold text-navy">
                    <Target className="h-6 w-6 text-brand-500" />
                    {mission?.heading || 'Our Mission'}
                  </h2>
                  <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                    {mission?.description || 'To deliver practical, reliable and creative digital solutions that help individuals, businesses and organisations in Kasese and beyond achieve more through technology.'}
                  </p>
                </div>
              )}
              {vision?.is_visible !== false && (
                <div className="card border-l-4 border-l-accent-500 p-6">
                  <h2 className="flex items-center gap-3 text-xl font-extrabold text-navy">
                    <Eye className="h-6 w-6 text-accent-500" />
                    {vision?.heading || 'Our Vision'}
                  </h2>
                  <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                    {vision?.description || 'To be a trusted technology partner, known for practical solutions, professional creativity and reliable support.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* FEATURED SERVICES */}
      {svcSec?.is_visible !== false && (
        <section className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <SectionHeading title={svcSec?.heading || 'Our Services'} description={svcSec?.description} />
            {servicesToShow.length ? (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {servicesToShow.map((svc, i) => <Reveal key={svc.id} delay={i * 70}><ServiceCard service={svc} /></Reveal>)}
              </div>
            ) : (
              <p className="mt-10 text-center text-slate-500">Services will be listed here soon.</p>
            )}
            <div className="mt-10 text-center">
              <Link to="/services" className="btn-outline">View All Services <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </section>
      )}

      {/* ABOUT PREVIEW */}
      {aboutSec?.is_visible !== false && (
        <section className="bg-mist">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
            <div>
              {aboutSec?.image_url || s.about_image_url ? (
                <img src={aboutSec?.image_url || s.about_image_url} alt="About LFD Technologies" loading="lazy" className="h-72 w-full rounded-2xl object-cover shadow-card sm:h-96" />
              ) : (
                <div className="flex h-72 items-center justify-center rounded-2xl bg-brand-600 text-center shadow-card sm:h-96" role="img" aria-label="LFD Technologies workspace">
                  <div>
                    <p className="text-4xl font-extrabold text-white">LFD</p>
                    <p className="mt-1 text-sm font-semibold uppercase tracking-widest text-brand-100">{s.tagline}</p>
                  </div>
                </div>
              )}
            </div>
            <div>
              <SectionHeading align="left" title={aboutSec?.heading || 'About LFD Technologies'} description={aboutSec?.description} />
              <p className="mt-5 text-[15px] leading-relaxed text-slate-600">
                {s.company_name} is a multipurpose IT and digital solutions company based in {s.location}. We help individuals,
                businesses and organisations achieve more, through practical software, modern websites, creative design and reliable IT support.
              </p>
              <ul className="mt-5 space-y-2.5">
                {['Software systems & websites', 'Graphics design & printing', 'Photography & video content', 'IT support & computer training'].map(item => (
                  <li key={item} className="flex items-center gap-2.5 text-sm font-medium text-navy">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-500" /> {item}
                  </li>
                ))}
              </ul>
              <Link to="/about" className="btn-primary mt-7">Learn More About Us <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </section>
      )}

      {/* FEATURED PROJECTS */}
      {projSec?.is_visible !== false && (
        <section className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <SectionHeading title={projSec?.heading || 'Featured Projects'} description={projSec?.description} />
            {projectsToShow.length ? (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {projectsToShow.map((p, i) => <Reveal key={p.id} delay={i * 90}><ProjectCard project={p} /></Reveal>)}
              </div>
            ) : (
              <p className="mt-10 text-center text-slate-500">Portfolio projects will be showcased here soon.</p>
            )}
            <div className="mt-10 text-center">
              <Link to="/portfolio" className="btn-outline">View Full Portfolio <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </section>
      )}

      {/* WHY CHOOSE US */}
      {whySec?.is_visible !== false && whyPoints.length > 0 && (
        <section className="bg-brand-50">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <SectionHeading title={whySec?.heading || 'Why Choose Us'} description={whySec?.description || 'Solutions designed around your business needs.'} />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {whyPoints.map((point, i) => {
                const Icon = WHY_ICONS[i % WHY_ICONS.length];
                return (
                  <Reveal key={point} delay={i * 70}>
                    <div className="card h-full p-5 text-center">
                      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/10 text-brand-600"><Icon className="h-6 w-6" /></span>
                      <p className="mt-3 text-sm font-bold leading-snug text-navy">{point}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TEAM */}
      {teamSec?.is_visible !== false && teamMembers.length > 0 && (
        <section className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <TeamSection members={teamMembers} heading={teamSec?.heading || 'Meet Our Team'} description={teamSec?.description} />
          </div>
        </section>
      )}

      {/* TESTIMONIALS */}
      {testSec?.is_visible !== false && testimonials.length > 0 && (
        <section className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <SectionHeading title={testSec?.heading || 'What Our Customers Say'} description={testSec?.description} />
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {testimonials.map((t, i) => (
                <Reveal key={t.id} delay={i * 90}>
                <figure className="card flex h-full flex-col p-6">
                  <Quote className="h-7 w-7 text-accent-500" />
                  <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-slate-700">“{t.testimonial}”</blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                    {t.image_url ? (
                      <img src={t.image_url} alt={t.customer_name} loading="lazy" className="h-11 w-11 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">{t.customer_name.slice(0, 1)}</span>
                    )}
                    <span>
                      <span className="block text-sm font-bold text-navy">{t.customer_name}</span>
                      {t.customer_position && <span className="block text-xs text-slate-500">{t.customer_position}</span>}
                    </span>
                  </figcaption>
                </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      {ctaSec?.is_visible !== false && (
        <section className="bg-navy">
          <div className="mx-auto max-w-4xl px-4 py-8 text-center sm:px-6 lg:py-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{ctaSec?.heading || "Let's Build Something Great Together"}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-300">
              {ctaSec?.description || "Tell us about your project or challenge, we'll help you find a practical digital solution."}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/contact" className="btn-accent px-6 py-3 text-[15px]">Get a Free Quote <ArrowRight className="h-4 w-4" /></Link>
              {s.whatsapp && (
                <a href={whatsappLink(s.whatsapp, 'Hello LFD Technologies, I would like a quote.')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-lg bg-white/10 px-6 py-3 text-[15px] font-semibold text-white ring-1 ring-white/40 transition hover:bg-white/20">
                  WhatsApp Us
                </a>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
