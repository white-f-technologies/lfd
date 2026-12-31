import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import WhatsAppFloat from './WhatsAppFloat';
import CookieBanner from './CookieBanner';
import AnalyticsTracker from './AnalyticsTracker';
import Seo from './Seo';
import { storedFontScale, applyFontScale } from '../../lib/utils';

export default function PublicLayout() {
  const location = useLocation();

  useEffect(() => {
    applyFontScale(storedFontScale());
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <Seo />
      <AnalyticsTracker />
      <Navbar />
      <main className="flex-1">
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
      <Footer />
      {/* Spacer so the fixed mobile tab bar never covers footer content */}
      <div className="h-[64px] bg-navy lg:hidden" aria-hidden="true" />
      <WhatsAppFloat />
      <CookieBanner />
    </div>
  );
}
