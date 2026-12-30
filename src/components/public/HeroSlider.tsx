import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Phone } from 'lucide-react';
import type { HeroSlide } from '../../types';
import { useCms } from '../../context/CmsContext';

/**
 * Homepage hero slider. Auto-advances every 6.5s unless hovered/focused or
 * the visitor prefers reduced motion. Slides come from the dashboard
 * (Hero Slides section); each has its own image, text and buttons.
 */
export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const { data } = useCms();
  const phone = data.settings.phone;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const timer = useRef<number | undefined>(undefined);

  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (count <= 1 || paused) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    timer.current = window.setInterval(() => setIndex(i => (i + 1) % count), 6500);
    return () => window.clearInterval(timer.current);
  }, [count, paused, index]);

  if (!count) return null;
  const slide = slides[index];

  return (
    <section
      className="relative overflow-hidden bg-navy"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured highlights"
    >
      {/* Slide images (crossfade + slow zoom on the active slide) */}
      {slides.map((s, i) => (
        <div key={s.id} className={`absolute inset-0 transition-opacity duration-1000 ${i === index ? 'opacity-100' : 'opacity-0'}`} aria-hidden={i !== index}>
          {s.image_url
            ? <img src={s.image_url} alt="" width={1600} height={900} decoding="async" fetchPriority={i === 0 ? 'high' : 'low'} className={`h-full w-full object-cover ${i === index ? 'kenburns' : ''}`} loading={i === 0 ? 'eager' : 'lazy'} />
            : <div className="h-full w-full bg-navy" />}
        </div>
      ))}
      <div className="absolute inset-0 bg-navy/65" aria-hidden="true" />

      <div className="relative mx-auto flex min-h-[480px] max-w-7xl flex-col justify-center px-4 py-16 sm:px-6 lg:min-h-[540px] lg:px-8 lg:py-20">
        <div key={slide.id} className="max-w-3xl">
          {slide.subtitle && (
            <span className="animate-fade-up badge bg-white/10 text-brand-100 ring-1 ring-white/25" style={{ animationDelay: '0ms' }}>
              {slide.subtitle}
            </span>
          )}
          <h1 className="animate-fade-up mt-5 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[44px]" style={{ animationDelay: '90ms' }}>
            {slide.title}
          </h1>
          {slide.description && (
            <p className="animate-fade-up mt-5 max-w-xl text-[16px] leading-relaxed text-slate-200" style={{ animationDelay: '180ms' }}>
              {slide.description}
            </p>
          )}
          <div className="animate-fade-up mt-8 flex flex-wrap gap-3" style={{ animationDelay: '270ms' }}>
            {slide.primary_text && slide.primary_link && (
              <Link to={slide.primary_link} className="btn-accent px-6 py-3 text-[15px]">
                {slide.primary_text} <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            {slide.secondary_text && slide.secondary_link && (
              <Link to={slide.secondary_link} className="inline-flex items-center justify-center gap-2 rounded-lg bg-white/10 px-6 py-3 text-[15px] font-semibold text-white ring-1 ring-white/40 transition hover:bg-white/20">
                {slide.secondary_text}
              </Link>
            )}
          </div>
          {phone && index === 0 && (
            <a href={`tel:${phone.replace(/\s/g, '')}`} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-100 hover:text-white" style={{ animationDelay: '360ms' }}>
              <Phone className="h-4 w-4 text-accent-400" /> Call us: {phone}
            </a>
          )}
        </div>
      </div>

      {count > 1 && (
        <>
          <div className="absolute bottom-5 right-4 z-10 flex items-center gap-2 sm:right-6">
            <button onClick={() => go(index - 1)} aria-label="Previous slide"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/30 backdrop-blur transition hover:bg-white/25">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button onClick={() => go(index + 1)} aria-label="Next slide"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/30 backdrop-blur transition hover:bg-white/25">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2" role="tablist" aria-label="Choose slide">
            {slides.map((s, i) => (
              <button key={s.id} role="tab" aria-selected={i === index} aria-label={`Slide ${i + 1}: ${s.title}`}
                onClick={() => go(i)}
                className={`h-2.5 rounded-full transition-all duration-300 ${i === index ? 'w-9 bg-accent-400' : 'w-2.5 bg-white/50 hover:bg-white/80'}`} />
            ))}
          </div>
          <div className="absolute bottom-7 left-6 z-10 hidden text-xs font-semibold tracking-widest text-white/70 sm:block" aria-hidden="true">
            {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </div>
        </>
      )}
    </section>
  );
}
