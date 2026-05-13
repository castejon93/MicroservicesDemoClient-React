// src/components/ProtectedRoute.test.jsx
// Tests for the ProtectedRoute component.
// It should render children when the user is logged in,
// and redirect to /login when not.

import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { AuthContext } from '../context/AuthContext';

// Helper: renders ProtectedRoute inside a MemoryRouter with
// a controlled AuthContext value. MemoryRouter allows us to
// set an initial URL without needing a real browser.
function renderWithAuth(user, initialPath = '/dashboard') {
  const contextValue = {
    user,
    loading: false,
    error: null,
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
  };

  return render(
    <AuthContext.Provider value={contextValue}>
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
                {/* This is the protected content */}
                <div>Protected Dashboard</div>
              </ProtectedRoute>
            }
          />
          {/* The login route is where unauthenticated users get redirected */}
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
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