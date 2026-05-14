// src/hooks/useAuth.test.js
// Tests for the useAuth() hook — now backed by Redux instead of AuthContext.
// We create a real (but isolated) Redux store per test using configureStore,
// then wrap the hook in a <Provider> so useSelector/useDispatch work.

import React from 'react';
import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { useAuth } from './useAuth';
import authReducer from '../store/authSlice';

// Mock the API layer — no real HTTP calls in unit tests
jest.mock('../api/authApi', () => ({
  loginUser: jest.fn(),
  registerUser: jest.fn(),
  logoutUser: jest.fn(),
}));

import { loginUser, registerUser, logoutUser } from '../api/authApi';

// localStorage mock — gives us clean, inspectable storage per test
const localStorageMock = (() => {
  let store = {};
  return {
    getItem:    (key)        => store[key] ?? null,
    setItem:    (key, value) => { store[key] = String(value); },
    removeItem: (key)        => { delete store[key]; },
    clear:      ()           => { store = {}; },
  };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------
// Creates a fresh isolated store + a Provider wrapper for each test.
// preloadedState overrides the slice's initialState, letting us start
// tests with a specific auth state (e.g. an already-logged-in user).
function makeWrapper(preloadedState = {}) {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: { user: null, loading: false, error: null, ...preloadedState },
    },
  });
  // renderHook's 'wrapper' option wraps the hook in this component tree
  const wrapper = ({ children }) => (
    <Provider store={store}>{children}</Provider>
  );
  return { store, wrapper };
}

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
});

// ---------------------------------------------------------------------------
// State selectors
// ---------------------------------------------------------------------------
describe('useAuth — reading Redux state', () => {
  it('returns initial null user when store has no user', () => {
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useAuth(), { wrapper });

    // useSelector reads state.auth from the Redux store
    expect(result.current.user).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('returns the logged-in user when the store contains one', () => {
    const mockUser = { id: '1', username: 'john', email: 'john@example.com' };
    // preloadedState injects a user without going through loginThunk
    const { wrapper } = makeWrapper({ user: mockUser });
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.user).toEqual(mockUser);
  });
});

// ---------------------------------------------------------------------------
// login()
// ---------------------------------------------------------------------------
describe('useAuth — login()', () => {
  it('returns success and updates Redux user state on valid credentials', async () => {
    // Arrange: API returns a successful auth response
    loginUser.mockResolvedValueOnce({
      data: {
        success: true,
        accessToken: 'access-abc',
        refreshToken: 'refresh-xyz',
        user: { id: '1', username: 'john', email: 'john@example.com' },
      },
    });

    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useAuth(), { wrapper });

    // Act: call login and flush all async state updates
    let loginResult;
    await act(async () => {
      loginResult = await result.current.login('john@example.com', 'Secret@123');
    });

    // Assert: caller gets success flag
    expect(loginResult.success).toBe(true);

    // Assert: Redux store now holds the user
    expect(result.current.user).toEqual({
      id: '1',
      username: 'john',
      email: 'john@example.com',
    });

    // Assert: tokens persisted for the axios interceptor
    expect(localStorage.getItem('accessToken')).toBe('access-abc');
    expect(localStorage.getItem('refreshToken')).toBe('refresh-xyz');

    // Assert: loading cleared after thunk completes
    expect(result.current.loading).toBe(false);
  });

  it('returns failure and stores error when server rejects credentials', async () => {
    loginUser.mockResolvedValueOnce({
      data: { success: false, message: 'Invalid credentials' },
    });

    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useAuth(), { wrapper });

    let loginResult;
    await act(async () => {
      loginResult = await result.current.login('john@example.com', 'wrongpassword');
    });

    expect(loginResult.success).toBe(false);
    expect(loginResult.message).toBe('Invalid credentials');

    // Redux error state updated — UI can display the message
    expect(result.current.error).toBe('Invalid credentials');

    // No user or tokens stored on failure
    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('accessToken')).toBeNull();
  });

  it('returns failure when the API call throws (network error)', async () => {
    loginUser.mockRejectedValueOnce({
      response: { data: { message: 'Service unavailable' } },
    });

    const { wrapper } = makeWrapper();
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
describe('useAuth — register()', () => {
  it('auto-logs in after successful registration', async () => {
    registerUser.mockResolvedValueOnce({
      data: {
        success: true,
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
        user: { id: '2', username: 'jane' },
      },
    });

    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useAuth(), { wrapper });

    let registerResult;
    await act(async () => {
      registerResult = await result.current.register({
        username: 'jane',
        email: 'jane@example.com',
        password: 'Secret@123',
      });
    });

    expect(registerResult.success).toBe(true);
    // After registration, user should be set (auto-login)
    expect(result.current.user).toEqual({ id: '2', username: 'jane' });
    expect(localStorage.getItem('accessToken')).toBe('new-access');
  });
});

// ---------------------------------------------------------------------------
// logout()
// ---------------------------------------------------------------------------
describe('useAuth — logout()', () => {
  it('clears user from the store and removes tokens from localStorage', async () => {
    logoutUser.mockResolvedValueOnce({});

    // Start with a logged-in user
    const { wrapper } = makeWrapper({ user: { id: '1', username: 'john' } });
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.logout();
    });

    // Redux store user cleared
    expect(result.current.user).toBeNull();
    // Tokens removed
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// clearError()
// ---------------------------------------------------------------------------
describe('useAuth — clearError()', () => {
  it('resets the error state to null', () => {
    // Start with an error already in the store
    const { wrapper } = makeWrapper({ error: 'Previous error' });
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.error).toBe('Previous error');

    // clearError dispatches the synchronous clearError action
    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeNull();
  });
});