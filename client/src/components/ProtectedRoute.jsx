import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="hb-loading-screen d-flex flex-column align-items-center justify-content-center min-vh-100">
        <div className="spinner-border hb-spinner mb-3" role="status" aria-hidden="true" />
        <p className="text-muted small mb-0">Verifying admin session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
