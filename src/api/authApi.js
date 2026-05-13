import axiosInstance from './axiosInstance';

// POST /api/auth/register
// Body matches RegisterRequestDto:
//   username, email, password, confirmPassword, firstName, lastName
// Returns AuthResponseDto: { success, message, accessToken, refreshToken, expiresAt, user }
export const registerUser = (data) =>
  axiosInstance.post('/api/auth/register', data);

// POST /api/auth/login
// Body matches LoginRequestDto:
//   emailOrUsername, password
// Returns AuthResponseDto with tokens
export const loginUser = (data) =>
  axiosInstance.post('/api/auth/login', data);

// POST /api/auth/refresh-token
// Body matches RefreshTokenRequestDto:
//   accessToken, refreshToken
// Returns AuthResponseDto with new tokens
export const refreshToken = (data) =>
  axiosInstance.post('/api/auth/refresh-token', data);

// POST /api/auth/logout
// Requires Authorization: Bearer <token>  (handled by interceptor)
// Revokes the current user's refresh token on the server
export const logoutUser = () =>
  axiosInstance.post('/api/auth/logout');

// GET /api/auth/me
// Requires Authorization: Bearer <token>
// Returns { id, email, name, role } extracted from the JWT claims
export const getCurrentUser = () =>
  axiosInstance.get('/api/auth/me');