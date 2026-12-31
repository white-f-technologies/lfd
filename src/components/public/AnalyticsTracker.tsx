import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Sends a page_view to the Google tag on in-app (SPA) navigations.
 * The initial load is handled by the tag itself; admin routes never
 * reach this component (public layout only) and the tag is not loaded there.
 */
export default function AnalyticsTracker() {
  const location = useLocation();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const w = window as unknown as { gtag?: (...args: unknown[]) => void };
    if (typeof w.gtag === 'function') {
      w.gtag('event', 'page_view', {
        page_path: location.pathname,
        page_title: document.title,
      });
    }
  }, [location.pathname]);

  return null;
}
