import { useMemo, useState } from 'react';
import { useCms } from '../../context/CmsContext';
import { ProjectCard } from '../../components/public/cards';
import Reveal from '../../components/public/Reveal';
import { PROJECT_CATEGORIES } from '../../types';

export default function Portfolio() {
  const { data } = useCms();
  const page = data.pages.find(p => p.slug === 'portfolio');
  const [category, setCategory] = useState<string>('All Projects');

  const published = data.projects.filter(p => p.is_published).sort((a, b) => a.display_order - b.display_order);
  const categories = useMemo(() => {
    const present = new Set(published.map(p => p.category));
    const ordered = PROJECT_CATEGORIES.filter(c => c === 'All Projects' || present.has(c));
    const extra = [...present].filter(c => !(PROJECT_CATEGORIES as readonly string[]).includes(c));
    return [...ordered, ...extra];
  }, [published]);

  const filtered = category === 'All Projects' ? published : published.filter(p => p.category === category);

  return (
    <>
      <section className="bg-navy">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-accent-400">Our Work</span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Turning Ideas Into Digital Solutions</h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-300">
            {page?.content || 'Explore some of the websites, software systems and digital solutions developed by LFD Technologies.'}
          </p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter projects by category">
            {categories.map(c => (
              <button key={c} role="tab" aria-selected={category === c} onClick={() => setCategory(c)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${category === c ? 'bg-brand-500 text-white shadow-sm' : 'border border-slate-300 bg-white text-navy hover:border-brand-400 hover:text-brand-700'}`}>
                {c}
              </button>
            ))}
          </div>

          {filtered.length ? (
            <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 70}><ProjectCard project={p} /></Reveal>)}
            </div>
          ) : (
            <div className="card mx-auto mt-10 max-w-lg p-10 text-center">
              <p className="font-semibold text-navy">No projects in this category yet.</p>
              <p className="mt-2 text-sm text-slate-500">Try another category, or browse all projects.</p>
              <button onClick={() => setCategory('All Projects')} className="btn-primary mt-5">View All Projects</button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
