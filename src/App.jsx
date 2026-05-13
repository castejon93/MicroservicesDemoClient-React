import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProductsPage from './pages/ProductsPage';

// QueryClient manages the React Query cache for all product requests
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,            // Retry failed requests once
      staleTime: 30_000,   // Consider data fresh for 30 seconds
    },
  },
});

export default function App() {
  return (
    // QueryClientProvider must wrap everything that uses React Query
    <QueryClientProvider client={queryClient}>
      {/* AuthProvider must wrap everything that uses useAuth() */}
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes — no token needed (matches AllowAnonymous in AuthController) */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected route — redirects to /login if no user in context */}
            <Route
              path="/products"
              element={
                <ProtectedRoute>
                  <ProductsPage />
                </ProtectedRoute>
              }
            />

            {/* Default redirect */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}