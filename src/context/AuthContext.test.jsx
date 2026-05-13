// src/context/AuthContext.test.jsx
// Integration-style unit tests for AuthContext's login, register, and logout logic.
// We mock the API module so no real HTTP requests are made.
// We use @testing-library/react's 'act' to handle state updates properly.

import React from 'react';
import { renderHook, act } from '@testing-library/react';
import { AuthProvider } from './AuthContext';
import { useAuth } from '../hooks/useAuth';

// Mock the API module — we want to control what loginUser/registerUser/logoutUser return
jest.mock('../api/authApi', () => ({
  loginUser: jest.fn(),
  registerUser: jest.fn(),
  logoutUser: jest.fn(),
}));

import { loginUser, registerUser, logoutUser } from '../api/authApi';

// Mock localStorage — jsdom provides a real one, but we want to inspect it
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] ?? null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; },
  };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// A helper wrapper that provides AuthProvider to our test hooks
const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
});

// ---------------------------------------------------------------------------
// login()
// ---------------------------------------------------------------------------
describe('AuthContext — login()', () => {
  it('stores tokens and sets user state on successful login', async () => {
    // Arrange: simulate a successful API response matching AuthResponseDto
    loginUser.mockResolvedValueOnce({
      data: {
        success: true,
        accessToken: 'access-abc',
        refreshToken: 'refresh-xyz',
        user: { id: '1', username: 'john', email: 'john@example.com' },
      },
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    // Act: call login and wait for all state updates to complete
    let loginResult;
    await act(async () => {
      loginResult = await result.current.login('john@example.com', 'Secret@123');
    });

    // Assert: success flag returned to caller
    expect(loginResult.success).toBe(true);

    // Assert: tokens stored in localStorage (used by the axios interceptor)
    expect(localStorage.getItem('accessToken')).toBe('access-abc');
    expect(localStorage.getItem('refreshToken')).toBe('refresh-xyz');

    // Assert: user state updated in context
    expect(result.current.user).toEqual({ id: '1', username: 'john', email: 'john@example.com' });

    // Assert: loading state cleaned up
    expect(result.current.loading).toBe(false);
  });

  it('sets error state and returns failure on unsuccessful login', async () => {
    // Simulate the server returning success: false (wrong password)
    loginUser.mockResolvedValueOnce({
      data: {
        success: false,
        message: 'Invalid credentials',
      },
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    let loginResult;
    await act(async () => {
      loginResult = await result.current.login('john@example.com', 'wrongpassword');
    });

    expect(loginResult.success).toBe(false);
    expect(loginResult.message).toBe('Invalid credentials');

    // Error should be stored in context for UI to display
    expect(result.current.error).toBe('Invalid credentials');

    // No tokens or user should be stored
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(result.current.user).toBeNull();
  });

  it('handles network errors gracefully', async () => {
    // Simulate a network failure (axios throws)
    const networkError = { response: { data: { message: 'Service unavailable' } } };
    loginUser.mockRejectedValueOnce(networkError);

    const { result } = renderHook(() => useAuth(), { wrapper });

    let loginResult;
    await act(async () => {
      loginResult = await result.current.login('john@example.com', 'Secret@123');
    });

    expect(loginResult.success).toBe(false);
    expect(loginResult.message).toBe('Service unavailable');
    expect(result.current.error).toBe('Service unavailable');
  });
});

// ---------------------------------------------------------------------------
// register()
// ---------------------------------------------------------------------------
describe('AuthContext — register()', () => {
  it('auto-logs in after successful registration', async () => {
    registerUser.mockResolvedValueOnce({
      data: {
        success: true,
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
        user: { id: '2', username: 'jane' },
      },
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.register({
        username: 'jane',
        email: 'jane@example.com',
        password: 'Secret@123',
        confirmPassword: 'Secret@123',
        firstName: 'Jane',
        lastName: 'Doe',
      });
    });

    // After registration, the user should be logged in automatically
    expect(result.current.user).toEqual({ id: '2', username: 'jane' });
    expect(localStorage.getItem('accessToken')).toBe('new-access');
  });
});

// ---------------------------------------------------------------------------
// logout()
// ---------------------------------------------------------------------------
describe('AuthContext — logout()', () => {
  it('clears user state and removes tokens from localStorage', async () => {
    // Simulate a previously logged-in user
    loginUser.mockResolvedValueOnce({
      data: {
        success: true,
        accessToken: 'access-abc',
        refreshToken: 'refresh-xyz',
        user: { id: '1', username: 'john' },
      },
    });
    logoutUser.mockResolvedValueOnce({});

    const { result } = renderHook(() => useAuth(), { wrapper });

    // First log in
    await act(async () => {
      await result.current.login('john@example.com', 'Secret@123');
    });
    expect(result.current.user).not.toBeNull();

    // Then log out
    await act(async () => {
      await result.current.logout();
    });

    // User should be cleared
    expect(result.current.user).toBeNull();

    // Tokens should be removed from localStorage
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
  });
});