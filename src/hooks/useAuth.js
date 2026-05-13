import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

// Convenience hook — use this in any component instead of
// importing AuthContext + useContext everywhere
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}