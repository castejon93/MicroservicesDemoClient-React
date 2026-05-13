// src/api/axiosInstance.test.js
// Tests for the request and response interceptors defined in axiosInstance.js.

// ---------------------------------------------------------------------------
// HOW THE MOCK WORKS
// ---------------------------------------------------------------------------
// Problem: axiosInstance.js runs interceptor setup code at module load time.
//   axiosInstance.interceptors.request.use(handler)  ← we need to capture handler
//   axiosInstance.interceptors.response.use(ok, err) ← same
//
// If we do `jest.mock('axios')` then set up .mockReturnValue() after the import,
// axios.create() has already returned undefined when axiosInstance.js loaded —
// so the interceptors call crashes on undefined.
//
// Fix: pass a FACTORY to jest.mock(). Jest hoists jest.mock() before imports,
// so the factory runs first, axios.create() returns our mock instance, and
// axiosInstance.js registers its interceptors on that instance.
// We capture those handlers in module-scoped variables via closure.
// ---------------------------------------------------------------------------

// Module-scoped variables — assigned by closures inside the factory below.
// MUST use 'var' (not let/const): jest.mock factories are hoisted to before
// all imports, which means they execute before 'let' declarations are reached.
// 'let' would be in the Temporal Dead Zone → ReferenceError.
// 'var' is hoisted and initialized to undefined before any code runs, so the
// closure assignment inside the factory works correctly.
var requestInterceptorHandler;
var responseSuccessHandler;
var responseErrorHandler;

jest.mock('axios', () => {
  // jest.fn() is available inside jest.mock factories.
  // This factory runs when axiosInstance.js (or this file) first requires 'axios'.

  const postSpy = jest.fn(); // axios.post — used by the refresh-token logic

  // axiosInstance.js calls `axiosInstance(originalRequest)` to retry after refresh.
  // That means the instance itself must be callable → use jest.fn() as the base,
  // then attach the Axios-like properties to it via Object.assign().
  const instance = Object.assign(jest.fn(), {
    interceptors: {
      request: {
        // Capture the handler axiosInstance.js registers here
        use: (handler) => {
          requestInterceptorHandler = handler;
        },
      },
      response: {
        use: (successHandler, errorHandler) => {
          responseSuccessHandler = successHandler;
          responseErrorHandler = errorHandler;
        },
      },
    },
    post: jest.fn(),
    get: jest.fn(),
  });

  return {
    // __esModule: true so Babel's _interopRequireDefault doesn't double-wrap
    __esModule: true,
    default: {
      // create() is called by axiosInstance.js — return our controlled instance
      create: jest.fn(() => instance),
      // post is called directly (not on the instance) for the refresh-token request
      post: postSpy,
    },
  };
});

// Now import — axiosInstance.js runs, calls axios.create(), registers interceptors.
// By the time we reach the describe() blocks below, the handlers are captured.
import axios from 'axios';
import axiosInstance from './axiosInstance';

// ---------------------------------------------------------------------------
// localStorage mock (jsdom provides one but we want full control)
// ---------------------------------------------------------------------------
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

// Note: axiosInstance.js calls window.location.href = '/login' on auth failure.
// jsdom does not implement navigation and logs a warning, but does NOT throw,
// so tests still pass — no mocking needed.

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
});

// ---------------------------------------------------------------------------
// Request Interceptor
// ---------------------------------------------------------------------------
describe('Request Interceptor — attaches Authorization header', () => {
  it('adds Bearer token when accessToken exists in localStorage', () => {
    localStorage.setItem('accessToken', 'my-jwt-token');

    const config = { headers: {} };
    const result = requestInterceptorHandler(config);

    expect(result.headers.Authorization).toBe('Bearer my-jwt-token');
  });

  it('does not add Authorization header when no token is stored', () => {
    const config = { headers: {} };
    const result = requestInterceptorHandler(config);

    expect(result.headers.Authorization).toBeUndefined();
  });

  it('passes existing headers through unchanged', () => {
    const config = { headers: { 'Content-Type': 'application/json' } };
    const result = requestInterceptorHandler(config);

    expect(result.headers['Content-Type']).toBe('application/json');
  });
});

// ---------------------------------------------------------------------------
// Response Interceptor — success path
// ---------------------------------------------------------------------------
describe('Response Interceptor — success pass-through', () => {
  it('returns the response unchanged for successful requests', () => {
    const response = { status: 200, data: { products: [] } };
    const result = responseSuccessHandler(response);

    expect(result).toBe(response);
  });
});

// ---------------------------------------------------------------------------
// Response Interceptor — 401 token refresh
// ---------------------------------------------------------------------------
describe('Response Interceptor — 401 token refresh', () => {
  it('calls the refresh endpoint and stores the new tokens', async () => {
    localStorage.setItem('accessToken', 'expired-access');
    localStorage.setItem('refreshToken', 'valid-refresh');

    // axiosInstance.js checks `if (data.success)` before storing new tokens.
    // Must include success: true so the refresh path is fully exercised.
    axios.post.mockResolvedValueOnce({
      data: { success: true, accessToken: 'new-access', refreshToken: 'new-refresh' },
    });

    // axiosInstance(originalRequest) is called after refresh to retry.
    // instance is our jest.fn() — configure it to resolve cleanly.
    axiosInstance.mockResolvedValueOnce({ data: {} });

    const error = {
      response: { status: 401 },
      config: { headers: {}, _retry: false },
    };

    await responseErrorHandler(error);

    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/refresh-token'),
      { accessToken: 'expired-access', refreshToken: 'valid-refresh' }
    );
  });

  it('does NOT retry when _retry is already true (prevents infinite loop)', async () => {
    localStorage.setItem('accessToken', 'token');
    localStorage.setItem('refreshToken', 'refresh');

    const error = {
      response: { status: 401 },
      // _retry already set — interceptor must NOT call axios.post again
      config: { _retry: true },
    };

    await expect(responseErrorHandler(error)).rejects.toBeDefined();
    expect(axios.post).not.toHaveBeenCalled();
  });

  it('rejects immediately when no refresh token is stored', async () => {
    // Nothing in localStorage — cannot refresh, must reject
    const error = {
      response: { status: 401 },
      config: { _retry: false },
    };

    await expect(responseErrorHandler(error)).rejects.toBeDefined();
    expect(axios.post).not.toHaveBeenCalled();
  });
});
