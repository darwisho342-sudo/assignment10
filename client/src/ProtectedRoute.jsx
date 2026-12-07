import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

export default function ProtectedRoute() {
  const { token, checking } = useAuth();
  const { pathname, search, hash } = useLocation();

  if (checking) return <main className="login-panel">Checking your session…</main>;
  if (!token) return <Navigate to="/login" state={{ from: pathname + search + hash }} replace />;
  return <Outlet />;
}
