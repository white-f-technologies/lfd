import { lazy, Suspense } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { Home as HomeIcon, Loader2 } from 'lucide-react';
import PublicLayout from './components/public/PublicLayout';
import AdminLayout from './components/admin/AdminLayout';
import ProtectedRoute from './components/admin/ProtectedRoute';

// Route-level code splitting: each page loads only when visited, keeping the
// initial bundle small and fast (especially on mobile connections).
const Home = lazy(() => import('./pages/public/Home'));
const About = lazy(() => import('./pages/public/About'));
const Services = lazy(() => import('./pages/public/Services'));
const ServiceDetail = lazy(() => import('./pages/public/ServiceDetail'));
const Portfolio = lazy(() => import('./pages/public/Portfolio'));
const ProjectDetail = lazy(() => import('./pages/public/ProjectDetail'));
const Contact = lazy(() => import('./pages/public/Contact'));
const Login = lazy(() => import('./pages/admin/Login'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const PagesAdmin = lazy(() => import('./pages/admin/PagesAdmin'));
const HeroSlidesAdmin = lazy(() => import('./pages/admin/HeroSlidesAdmin'));
const ServicesAdmin = lazy(() => import('./pages/admin/ServicesAdmin'));
const PortfolioAdmin = lazy(() => import('./pages/admin/PortfolioAdmin'));
const MediaLibrary = lazy(() => import('./pages/admin/MediaLibrary'));
const EnquiriesAdmin = lazy(() => import('./pages/admin/EnquiriesAdmin'));
const TestimonialsAdmin = lazy(() => import('./pages/admin/TestimonialsAdmin'));
const TeamAdmin = lazy(() => import('./pages/admin/TeamAdmin'));
const SettingsAdmin = lazy(() => import('./pages/admin/SettingsAdmin'));
const AdminsAdmin = lazy(() => import('./pages/admin/AdminsAdmin'));

export function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-3 px-4 py-16 text-sm font-semibold text-navy" role="status">
      <Loader2 className="h-6 w-6 animate-spin text-brand-500" /> Loading…
    </div>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-6xl font-extrabold text-brand-200">404</p>
      <h1 className="mt-4 text-2xl font-extrabold text-navy">Page not found</h1>
      <p className="mt-2 text-sm text-slate-500">The page you're looking for doesn't exist or may have been moved.</p>
      <Link to="/" className="btn-primary mt-6"><HomeIcon className="h-4 w-4" /> Back to Homepage</Link>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public website */}
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="services" element={<Services />} />
          <Route path="services/:slug" element={<ServiceDetail />} />
          <Route path="portfolio" element={<Portfolio />} />
          <Route path="portfolio/:slug" element={<ProjectDetail />} />
          <Route path="contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Admin */}
        <Route path="admin/login" element={<Login />} />
        <Route path="admin" element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="pages" element={<PagesAdmin />} />
          <Route path="hero-slides" element={<HeroSlidesAdmin />} />
            <Route path="services" element={<ServicesAdmin />} />
            <Route path="portfolio" element={<PortfolioAdmin />} />
            <Route path="media" element={<MediaLibrary />} />
            <Route path="enquiries" element={<EnquiriesAdmin />} />
            <Route path="testimonials" element={<TestimonialsAdmin />} />
          <Route path="team" element={<TeamAdmin />} />
            <Route path="settings" element={<SettingsAdmin />} />
            <Route path="admins" element={<ProtectedRoute requireSuperAdmin />}>
              <Route index element={<AdminsAdmin />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
