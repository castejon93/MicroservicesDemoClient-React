// src/hooks/useAuth.test.js
// Tests for the useAuth() convenience hook.
// The hook just reads from AuthContext — we test both the happy path
// (inside a provider) and the error path (outside a provider).

import React from 'react';
import { renderHook } from '@testing-library/react';
import { useAuth } from './useAuth';
import { AuthContext } from '../context/AuthContext';

describe('useAuth', () => {
  it('throws an error when used outside of AuthProvider', () => {
    // renderHook renders the hook without any wrapper.
    // This means AuthContext.Provider is never in the tree,
    // so the context value is null and useAuth should throw.
    expect(() => {
      renderHook(() => useAuth());
    }).toThrow('useAuth must be used inside <AuthProvider>');
  });

  it('returns the context value when used inside AuthProvider', () => {
    // Arrange: create a fake context value matching the shape AuthContext provides
    const mockContextValue = {
      user: { id: '1', username: 'john', email: 'john@example.com' },
      loading: false,
      error: null,
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
    };

    // Create a wrapper component that provides the context
    // renderHook's 'wrapper' option wraps the hook in this component tree
    const wrapper = ({ children }) => (
      <AuthContext.Provider value={mockContextValue}>
        {children}
      </AuthContext.Provider>
    );

    // Act
    const { result } = renderHook(() => useAuth(), { wrapper });

    // Assert: the hook returns exactly what the provider gave
    expect(result.current).toBe(mockContextValue);
    expect(result.current.user.username).toBe('john');
  });

  it('returns null user when no user is logged in', () => {
    const mockContextValue = {
      user: null,
      loading: false,
      error: null,
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
    };

    const wrapper = ({ children }) => (
      <AuthContext.Provider value={mockContextValue}>
        {children}
      </AuthContext.Provider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.user).toBeNull();
  });
});