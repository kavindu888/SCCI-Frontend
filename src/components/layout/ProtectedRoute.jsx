import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { decodeUser, isAuthenticated } from '@/lib/auth';
import { useCurrentUser } from '@/hooks/useCurrentUser';

// Redirects to /login (remembering where the user was headed) when there is no valid, unexpired token.
export default function ProtectedRoute() {
  const location = useLocation();
  if (!isAuthenticated()) return <Navigate to="/login" replace state={{ from: location }} />;
  // The API refuses everything else until the password is changed; this just takes the user there.
  if (decodeUser()?.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }
  return <Outlet />;
}

// Route-level permission guard: don't rely on hiding the nav link alone.
export function RequirePermission({ permission, children }) {
  const { can } = useCurrentUser();
  if (!can(permission)) return <Navigate to="/" replace />;
  return children;
}
