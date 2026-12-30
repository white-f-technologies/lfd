import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, ExternalLink, MessageCircle, CheckCircle2, Lightbulb } from 'lucide-react';
import { useCms } from '../../context/CmsContext';
import { ProjectCard, Placeholder } from '../../components/public/cards';
import { whatsappLink } from '../../lib/utils';

export default function ProjectDetail() {
  const { slug } = useParams();
  const { data } = useCms();
  const project = data.projects.find(p => p.slug === slug && p.is_published);
  if (!project) return <Navigate to="/portfolio" replace />;

  const images = data.projectImages.filter(i => i.project_id === project.id).sort((a, b) => a.display_order - b.display_order);
  const gallery = images.length ? images.map(i => i.image_url) : project.thumbnail_url ? [project.thumbnail_url] : [];
  const features = (project.features || '').split(/\n|•/).map(x => x.trim()).filter(Boolean);
  const techs = (project.technologies || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean);
  const related = data.projects.filter(p => p.is_published && p.id !== project.id && p.category === project.category)
    .concat(data.projects.filter(p => p.is_published && p.id !== project.id && p.category !== project.category)).slice(0, 3);
  const paragraphs = (project.detailed_description || project.description).split(/\n\n+/).filter(Boolean);

  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Link to="/portfolio" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-200 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> All Projects
          </Link>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="badge bg-white/10 text-brand-100 ring-1 ring-white/20">{project.category}</span>
            {project.is_featured && <span className="badge bg-accent-500 text-white">Featured Project</span>}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {project.logo_url && (
              <span className="flex items-center justify-center rounded-2xl bg-white px-4 py-2.5 shadow-card">
                <img src={project.logo_url} alt={`${project.title} logo`} className="h-14 w-auto max-w-[220px] object-contain" />
              </span>
            )}
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{project.title}</h1>
          </div>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-300">{project.description}</p>
          {project.live_url && (
            <a href={project.live_url} target="_blank" rel="noopener noreferrer" className="btn-accent mt-7">
              View Live Project <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          {gallery.length ? (
            <div className="grid gap-5 md:grid-cols-2">
              {gallery.map((src, i) => (
                <figure key={i} className="card overflow-hidden">
                  <img src={src} alt={`${project.title} screenshot ${i + 1}`} loading={i === 0 ? 'eager' : 'lazy'} className="h-72 w-full object-cover sm:h-80" />
                </figure>
              ))}
            </div>
          ) : (
            <Placeholder label={`${project.title}, screenshot coming soon`} className="h-72 rounded-2xl sm:h-80" />
          )}

          <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_340px]">
            <article className="space-y-10">
              <div>
                <h2 className="text-xl font-extrabold text-navy">Project Overview</h2>
                <div className="mt-4 space-y-4">
                  {paragraphs.map((p, i) => <p key={i} className="text-[15px] leading-relaxed text-slate-600">{p}</p>)}
                </div>
              </div>

              {project.problem && (
                <div className="card border-l-4 border-l-accent-500 p-6">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-navy"><Lightbulb className="h-5 w-5 text-accent-500" /> The Problem This Project Addresses</h2>
                  <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{project.problem}</p>
                </div>
              )}

              {features.length > 0 && (
                <div>
                  <h2 className="text-xl font-extrabold text-navy">Main Features</h2>
                  <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                    {features.map((f, i) => (
                      <li key={i} className="card flex items-start gap-3 p-4 transition hover:shadow-lift">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                          <CheckCircle2 className="h-5 w-5" />
                        </span>
                        <span className="pt-1.5 text-sm font-medium leading-relaxed text-navy">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>

            <aside className="space-y-5">
              <div className="card h-fit p-6">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Project Details</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-4"><dt className="text-slate-500">Project</dt><dd className="text-right font-semibold text-navy">{project.title}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-slate-500">Category</dt><dd className="text-right font-semibold text-navy">{project.category}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-slate-500">Developed by</dt><dd className="text-right font-semibold text-navy">{data.settings.company_name}</dd></div>
                </dl>
                {techs.length > 0 && (
                  <>
                    <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-slate-500">Technologies Used</h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {techs.map((t, i) => <span key={i} className="badge bg-mist text-navy ring-1 ring-slate-200">{t}</span>)}
                    </div>
                  </>
                )}
                {project.live_url && (
                  <a href={project.live_url} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6 w-full">
                    Open Live Demonstration <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>

              <div className="card bg-brand-50 p-6">
                <h2 className="text-base font-bold text-navy">Interested in a Similar Project?</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">Need something similar? Talk to us.</p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <Link to={`/contact?subject=${encodeURIComponent(`Enquiry about: ${project.title}`)}`} className="btn-accent w-full">Make an Enquiry</Link>
                  {data.settings.whatsapp && (
                    <a href={whatsappLink(data.settings.whatsapp, `Hello LFD Technologies, I would like to enquire about a project like ${project.title}.`)} target="_blank" rel="noopener noreferrer" className="btn-outline w-full">
                      <MessageCircle className="h-4 w-4 text-green-600" /> WhatsApp Us
                    </a>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-mist">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <h2 className="text-xl font-extrabold text-navy">Related Projects</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map(p => <ProjectCard key={p.id} project={p} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
