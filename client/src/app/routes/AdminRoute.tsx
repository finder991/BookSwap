import { Navigate, Outlet } from 'react-router-dom';
import { useIsAdmin } from '@/entities/session/model/useAuth';

export function AdminRoute() {
  const isAdmin = useIsAdmin();
  return isAdmin ? <Outlet /> : <Navigate to="/books" replace />;
}
