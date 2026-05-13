// src/api/authApi.test.js
// Tests for the thin API wrapper functions in authApi.js.
// Strategy: mock the axiosInstance module so no real HTTP calls are made.
// We verify that each function calls the right endpoint with the right data.

import { registerUser, loginUser, refreshToken, logoutUser, getCurrentUser } from './authApi';

// Mock the entire axiosInstance module.
// jest.mock() is hoisted to the top of the file automatically.
// Every imported method (get, post, put, delete) becomes a jest.fn() spy.
jest.mock('./axiosInstance', () => ({
  // __esModule: true tells Babel's _interopRequireDefault that this module
  // already has a proper .default export — without it, the default is
  // double-wrapped and axiosInstance.post becomes undefined.
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    interceptors: {
      // The axiosInstance file sets up interceptors at module load time.
      // We stub these so the setup code doesn't throw.
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  },
}));

// Import the mocked instance so we can configure return values and assert calls
import axiosInstance from './axiosInstance';

// Reset all mock call history before each test
// so tests don't bleed into each other
beforeEach(() => {
  jest.clearAllMocks();
});

// ---------------------------------------------------------------------------
// registerUser
// ---------------------------------------------------------------------------
describe('registerUser', () => {
  it('calls POST /api/auth/register with the provided form data', async () => {
    // Arrange: define what the fake server will return
    const mockResponse = {
      data: {
        success: true,
        accessToken: 'access-abc',
        refreshToken: 'refresh-xyz',
        user: { id: '1', username: 'john' },
      },
    };
    // Make axiosInstance.post return a resolved promise with mockResponse
    axiosInstance.post.mockResolvedValueOnce(mockResponse);

    const formData = {
      username: 'john',
      email: 'john@example.com',
      password: 'Secret@123',
      confirmPassword: 'Secret@123',
      firstName: 'John',
      lastName: 'Doe',
    };

    // Act
    const result = await registerUser(formData);

    // Assert: the function passed the correct URL and body to axios
    expect(axiosInstance.post).toHaveBeenCalledWith('/api/auth/register', formData);
    expect(axiosInstance.post).toHaveBeenCalledTimes(1);
    // Assert: the function returns the raw axios response (not just .data)
    expect(result).toEqual(mockResponse);
  });

  it('propagates errors thrown by axios', async () => {
    // Simulate a network error or 400 Bad Request
    const error = new Error('Network Error');
    axiosInstance.post.mockRejectedValueOnce(error);

    // registerUser itself doesn't catch errors — they bubble up to the caller (AuthContext)
    await expect(registerUser({})).rejects.toThrow('Network Error');
  });
});

// ---------------------------------------------------------------------------
// loginUser
// ---------------------------------------------------------------------------
describe('loginUser', () => {
  it('calls POST /api/auth/login with emailOrUsername and password', async () => {
    axiosInstance.post.mockResolvedValueOnce({ data: { success: true } });

    const credentials = { emailOrUsername: 'john@example.com', password: 'Secret@123' };
    await loginUser(credentials);

    expect(axiosInstance.post).toHaveBeenCalledWith('/api/auth/login', credentials);
  });
});

// ---------------------------------------------------------------------------
// refreshToken
// ---------------------------------------------------------------------------
describe('refreshToken', () => {
  it('calls POST /api/auth/refresh-token with access and refresh tokens', async () => {
    axiosInstance.post.mockResolvedValueOnce({ data: { success: true } });

    const tokens = { accessToken: 'old-access', refreshToken: 'old-refresh' };
    await refreshToken(tokens);

    expect(axiosInstance.post).toHaveBeenCalledWith('/api/auth/refresh-token', tokens);
  });
});

// ---------------------------------------------------------------------------
// logoutUser
// ---------------------------------------------------------------------------
describe('logoutUser', () => {
  it('calls POST /api/auth/logout with no body', async () => {
    axiosInstance.post.mockResolvedValueOnce({ data: {} });

    await logoutUser();

    // logoutUser passes no body — the Authorization header is added by the interceptor
    expect(axiosInstance.post).toHaveBeenCalledWith('/api/auth/logout');
  });
});

// ---------------------------------------------------------------------------
// getCurrentUser
// ---------------------------------------------------------------------------
describe('getCurrentUser', () => {
  it('calls GET /api/auth/me', async () => {
    axiosInstance.get.mockResolvedValueOnce({ data: { id: '1', email: 'john@example.com' } });

    await getCurrentUser();

    expect(axiosInstance.get).toHaveBeenCalledWith('/api/auth/me');
  });
});