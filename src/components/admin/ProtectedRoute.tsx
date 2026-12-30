import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ requireSuperAdmin = false }: { requireSuperAdmin?: boolean }) {
  const { user, loading, isSuperAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist">
        <div className="flex items-center gap-3 text-sm font-semibold text-navy">
          <Loader2 className="h-6 w-6 animate-spin text-brand-500" /> Checking your session…
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  if (requireSuperAdmin && !isSuperAdmin) return <Navigate to="/admin" replace />;
  return <Outlet />;
}
