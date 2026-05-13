import { createContext, useState, useCallback } from 'react';
import { loginUser, registerUser, logoutUser } from '../api/authApi';

// Create the context — consumed via useAuth() hook
export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Rehydrate user from localStorage on app start
  // so the user stays logged in after a page refresh
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ---------------------------------------------------------
  // login()
  // Calls POST /api/auth/login
  // On success, stores tokens + user info in localStorage
  // AuthResponseDto.user matches the UserInfo shape:
  //   { id, username, email, firstName, lastName, role }
  // ---------------------------------------------------------
  const login = useCallback(async (emailOrUsername, password) => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await loginUser({ emailOrUsername, password });

      if (data.success) {
        // Persist tokens for the axios interceptor
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
        return { success: true };
      } else {
        setError(data.message);
        return { success: false, message: data.message };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      setError(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  }, []);

  // ---------------------------------------------------------
  // register()
  // Calls POST /api/auth/register — also returns tokens,
  // so we can auto-login after registration
  // Password must satisfy the regex: uppercase, lowercase,
  // digit, and special char (@$!%*?&) — enforced by RegisterRequestDto
  // ---------------------------------------------------------
  const register = useCallback(async (formData) => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await registerUser(formData);

      if (data.success) {
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
        return { success: true };
      } else {
        setError(data.message);
        return { success: false, message: data.message };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      setError(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  }, []);

  // ---------------------------------------------------------
  // logout()
  // Calls POST /api/auth/logout — revokes the refresh token
  // on the Auth service's server side (in the database),
  // then clears all local state
  // ---------------------------------------------------------
  const logout = useCallback(async () => {
    try {
      await logoutUser(); // Server-side token revocation
    } catch {
      // Even if the server call fails, clear client state
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      setUser(null);
    }
  }, []);

  const value = { user, loading, error, login, register, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}