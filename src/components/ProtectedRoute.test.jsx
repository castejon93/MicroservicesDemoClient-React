// src/components/ProtectedRoute.test.jsx
// Tests for the ProtectedRoute component.
// It should render children when the user is logged in,
// and redirect to /login when not.

import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { ProtectedRoute } from './ProtectedRoute';
import authReducer from '../store/authSlice';

// Creates a Redux store pre-loaded with the given auth user (or null)
function makeStore(user = null) {
  return configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: { user, loading: false, error: null } },
  });
}

// Helper: renders ProtectedRoute inside a Redux Provider and MemoryRouter.
// MemoryRouter keeps routing in memory — no real browser URL needed.
function renderWithAuth(user, initialPath = '/dashboard') {
  const store = makeStore(user);

  return render(
    // Provider makes the Redux store available to useAuth() inside ProtectedRoute
    <Provider store={store}>
      {/*
        MemoryRouter keeps routing in memory — no real browser URL.
        initialEntries sets what URL the router "thinks" it's on.
      */}
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          {/* The protected route renders children if authenticated */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div>Protected Dashboard</div>
              </ProtectedRoute>
            }
          />
          {/* The login route is where unauthenticated users get redirected */}
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
}

describe('ProtectedRoute', () => {
  it('renders children when user is authenticated', () => {
    const loggedInUser = { id: '1', username: 'john', email: 'john@example.com' };

    renderWithAuth(loggedInUser);

    // The protected content should be visible
    expect(screen.getByText('Protected Dashboard')).toBeInTheDocument();
    // The login page should NOT be shown
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
  });

  it('redirects to /login when user is null (not authenticated)', () => {
    // Pass null as user — simulates a logged-out state
    renderWithAuth(null);

    // The user should be on the login page now
    expect(screen.getByText('Login Page')).toBeInTheDocument();
    // The protected content should NOT be visible
    expect(screen.queryByText('Protected Dashboard')).not.toBeInTheDocument();
  });
});