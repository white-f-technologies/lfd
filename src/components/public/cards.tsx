import { Link } from 'react-router-dom';
import {
  Palette, Globe, Server, Code2, Camera, Printer, Video, Wrench, GraduationCap,
  MonitorSmartphone, Briefcase, Headphones, ArrowRight, ExternalLink, Eye, FolderOpen,
} from 'lucide-react';
import type { Service, PortfolioProject } from '../../types';

export const SERVICE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Palette, Globe, Server, Code2, Camera, Printer, Video, Wrench, GraduationCap,
  MonitorSmartphone, Briefcase, Headphones,
};

export function ServiceIcon({ name, className = 'h-7 w-7' }: { name: string; className?: string }) {
  const Icon = SERVICE_ICONS[name] ?? Briefcase;
  return <Icon className={className} />;
}

export function Placeholder({ label, className = 'h-44' }: { label: string; className?: string }) {
  return (
    <div className={`flex ${className} w-full flex-col items-center justify-center gap-2 bg-brand-50 text-center text-brand-700`} role="img" aria-label={label}>
      <FolderOpen className="h-10 w-10 text-brand-300" />
      <span className="px-4 text-xs font-semibold uppercase tracking-wide text-brand-600">{label}</span>
      <span className="text-[11px] text-slate-400">Screenshot to be uploaded by administrator</span>
    </div>
  );
}

export function ServiceCard({ service }: { service: Service }) {
  return (
    <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lift">
      {service.image_url ? (
        <img src={service.image_url} alt={service.title} width={800} height={600} decoding="async" loading="lazy" className="h-44 w-full object-cover" />
      ) : (
        <div className="flex h-44 w-full items-center justify-center bg-brand-50">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-brand-500 shadow-card">
            <ServiceIcon name={service.icon} className="h-8 w-8" />
          </span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-[17px] font-bold text-navy">{service.title}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-3">{service.description}</p>
        <div className="mt-5 flex items-center justify-between gap-3">
          <Link to={`/services/${service.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700">
            Learn More<span className="sr-only"> about {service.title}</span> <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
          <Link to={`/contact?service=${encodeURIComponent(service.title)}`} className="text-sm font-semibold text-accent-600 hover:text-accent-700">
            Enquire
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ProjectCard({ project }: { project: PortfolioProject }) {
  return (
    <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lift">
      {project.logo_url ? (
        <Link to={`/portfolio/${project.slug}`} className="flex h-52 items-center justify-center bg-brand-50 p-6" aria-label={`${project.title} logo`}>
          <img src={project.logo_url} alt={`${project.title} logo`} width={800} height={520} decoding="async" loading="lazy" className="max-h-full w-auto max-w-full object-contain" />
        </Link>
      ) : project.thumbnail_url ? (
        <img src={project.thumbnail_url} alt={`${project.title} screenshot`} width={800} height={600} decoding="async" loading="lazy" className="h-52 w-full object-cover" />
      ) : (
        <Placeholder label={project.title} className="h-52" />
      )}
      <div className="flex flex-1 flex-col p-5">
        <span className="badge w-fit bg-brand-50 text-brand-700">{project.category}</span>
        <h3 className="mt-3 text-[17px] font-bold text-navy">{project.title}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-3">{project.description}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {project.live_url && (
            <a href={project.live_url} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm">
              View Project <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <Link to={`/portfolio/${project.slug}`} className="btn-outline btn-sm">
            <Eye className="h-3.5 w-3.5" /> Project Details<span className="sr-only"> for {project.title}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export function SectionHeading({ eyebrow, title, description, align = 'center' }: { eyebrow?: string; title: string; description?: string; align?: 'center' | 'left' }) {
  const alignCls = align === 'center' ? 'mx-auto text-center items-center' : 'text-left items-start';
  return (
    <div className={`flex max-w-2xl flex-col ${alignCls}`}>
      {eyebrow && <span className="text-xs font-bold uppercase tracking-[0.18em] text-accent-600">{eyebrow}</span>}
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">{title}</h2>
      <span className="mt-3 h-1 w-12 rounded-full bg-accent-500" aria-hidden="true" />
      {description && <p className="mt-4 text-[15px] leading-relaxed text-slate-600">{description}</p>}
    </div>
  );
}
