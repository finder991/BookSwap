import { Navigate, Outlet, useLocation, type Location } from 'react-router-dom';
import { useAuthStatus } from '@/entities/session/model/useAuth';
import { SessionRouteError, SessionRouteLoader } from './SessionRouteState';

export function GuestRoute() {
  const status = useAuthStatus();
  const location = useLocation();
  const from = (location.state as { from?: Location } | null)?.from;
  const destination = from ? `${from.pathname}${from.search}${from.hash}` : '/books';

  if (status === 'checking') return <SessionRouteLoader />;
  if (status === 'error') return <SessionRouteError />;

  return status === 'authenticated' ? <Navigate to={destination} replace /> : <Outlet />;
}
