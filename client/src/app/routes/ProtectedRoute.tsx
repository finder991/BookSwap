import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStatus } from '@/entities/session/model/useAuth';
import { SessionRouteError, SessionRouteLoader } from './SessionRouteState';

export function ProtectedRoute() {
  const status = useAuthStatus();
  const location = useLocation();

  if (status === 'checking') return <SessionRouteLoader />;
  if (status === 'error') return <SessionRouteError />;
  if (status === 'authenticated') return <Outlet />;

  return <Navigate to="/login" replace state={{ from: location }} />;
}
