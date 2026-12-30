import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { ServiceCard, ServiceIcon } from '../../components/public/cards';
import { whatsappLink } from '../../lib/utils';

export default function ServiceDetail() {
  const { slug } = useParams();
  const { data } = useCms();
  const service = data.services.find(s => s.slug === slug && s.is_published);
  if (!service) return <Navigate to="/services" replace />;

  const related = data.services.filter(s => s.is_published && s.id !== service.id).slice(0, 3);
  const paragraphs = (service.detailed_description || service.description).split(/\n\n+/).filter(Boolean);

  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Link to="/services" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-200 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> All Services
          </Link>
          <div className="mt-6 flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-accent-400 ring-1 ring-white/20">
              <ServiceIcon name={service.icon} className="h-7 w-7" />
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{service.title}</h1>
          </div>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-300">{service.description}</p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_340px] lg:px-8 lg:py-16">
          <article>
            {service.image_url && (
              <img src={service.image_url} alt={service.title} className="mb-8 h-72 w-full rounded-2xl object-cover shadow-card sm:h-96" />
            )}
            <div className="space-y-4">
              {paragraphs.map((p, i) => <p key={i} className="text-[15px] leading-relaxed text-slate-600">{p}</p>)}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={`/contact?service=${encodeURIComponent(service.title)}`} className="btn-accent px-6 py-3">
                Enquire About This Service <ArrowRight className="h-4 w-4" />
              </Link>
              {data.settings.whatsapp && (
                <a href={whatsappLink(data.settings.whatsapp, `Hello LFD Technologies, I would like to enquire about ${service.title}.`)} target="_blank" rel="noopener noreferrer" className="btn-outline px-6 py-3">
                  <MessageCircle className="h-4 w-4 text-green-600" /> WhatsApp Us
                </a>
              )}
            </div>
          </article>
          <aside className="card h-fit p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">At a Glance</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Service</dt><dd className="text-right font-semibold text-navy">{service.title}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Provider</dt><dd className="text-right font-semibold text-navy">{data.settings.company_name}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Location</dt><dd className="text-right font-semibold text-navy">{data.settings.location}</dd></div>
            </dl>
            <Link to="/contact" className="btn-primary mt-6 w-full">Request a Quote</Link>
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-mist">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <h2 className="text-xl font-extrabold text-navy">Related Services</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map(svc => <ServiceCard key={svc.id} service={svc} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
