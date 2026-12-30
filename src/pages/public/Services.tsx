import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { ServiceCard } from '../../components/public/cards';
import Reveal from '../../components/public/Reveal';

export default function Services() {
  const { data } = useCms();
  const page = data.pages.find(p => p.slug === 'services');
  const services = data.services.filter(s => s.is_published).sort((a, b) => a.display_order - b.display_order);

  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-accent-400">What We Offer</span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Our Services</h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-300">
            {page?.content || 'Professional IT, software, design and digital services for individuals, businesses and organisations.'}
          </p>
        </div>
      </section>
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          {services.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((svc, i) => <Reveal key={svc.id} delay={(i % 3) * 70}><ServiceCard service={svc} /></Reveal>)}
            </div>
          ) : (
            <div className="card mx-auto max-w-lg p-10 text-center">
              <p className="font-semibold text-navy">Services are being updated.</p>
              <p className="mt-2 text-sm text-slate-500">Please check back soon, or contact us directly for current offerings.</p>
            </div>
          )}
          <div className="card mt-12 flex flex-col items-center gap-4 bg-brand-50 p-8 text-center sm:flex-row sm:text-left">
            <div className="flex-1">
              <h2 className="text-lg font-extrabold text-navy">Not sure which service you need?</h2>
              <p className="mt-1 text-sm text-slate-600">Tell us what you're trying to achieve and we'll recommend a practical solution.</p>
            </div>
            <Link to="/contact" className="btn-accent shrink-0">Talk to Us <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
