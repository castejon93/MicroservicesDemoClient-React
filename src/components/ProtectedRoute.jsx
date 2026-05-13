import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

// Wraps any route that requires authentication.
// If there's no user in context, redirects to /login.
// The 'replace' prop replaces the history entry so the
// user can't press Back to get to the protected page.
export function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}