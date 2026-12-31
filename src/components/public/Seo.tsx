import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useCms } from '../../context/CmsContext';
import { applyFavicon } from '../../lib/utils';

/** Applies page-specific title/description from CMS pages + settings (SEO). */
export default function Seo() {
  const { data } = useCms();
  const location = useLocation();

  useEffect(() => {
    const slug = location.pathname === '/' ? 'home' : location.pathname.split('/')[1] || 'home';
    const page = data.pages.find(p => p.slug === slug);
    const title = page?.meta_title || data.settings.seo_title || data.settings.company_name;
    const desc = page?.meta_description || data.settings.seo_description || data.settings.description;
    document.title = title;
    const setMeta = (attrName: string, attrValue: string, value: string) => {
      let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };
    applyFavicon(data.settings.logo_url || data.settings.favicon_url || undefined);
    setMeta('name', 'description', desc);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', `${window.location.origin}${location.pathname}`);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', desc);
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = `${window.location.origin}${location.pathname}`;
  }, [location.pathname, data.pages, data.settings]);

  return null;
}
