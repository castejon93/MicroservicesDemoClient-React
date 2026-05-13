import axios from 'axios';

// All requests go through the API Gateway (port 5000).
// The gateway forwards /api/auth/* and /api/products/* to the correct microservice.
const BASE_URL = 'http://localhost:5000';

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// -------------------------------------------------------
// REQUEST INTERCEPTOR
// Automatically attaches the JWT access token to every
// outgoing request in the Authorization header.
// The gateway reads this to protect /api/products/* routes.
// -------------------------------------------------------
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// -------------------------------------------------------
// RESPONSE INTERCEPTOR
// Handles 401 Unauthorized responses automatically.
// When the access token expires, it uses the refresh token
// to get a new one (matching Auth service's /api/auth/refresh-token).
// If the refresh also fails, the user is logged out.
// -------------------------------------------------------
axiosInstance.interceptors.response.use(
  (response) => response, // Pass through successful responses
  async (error) => {
    const originalRequest = error.config;

    // Check if this is a 401 and we haven't already retried
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true; // Prevent infinite retry loops

      const refreshToken = localStorage.getItem('refreshToken');
      const accessToken = localStorage.getItem('accessToken');

      if (refreshToken && accessToken) {
        try {
          // POST /api/auth/refresh-token — matches RefreshTokenRequestDto
          const { data } = await axios.post(`${BASE_URL}/api/auth/refresh-token`, {
            accessToken,
            refreshToken,
          });

          if (data.success) {
            // Store the new tokens
            localStorage.setItem('accessToken', data.accessToken);
            localStorage.setItem('refreshToken', data.refreshToken);

            // Retry the original request with the new token
            originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
            return axiosInstance(originalRequest);
          }
        } catch {
          // Refresh failed — clear everything and redirect to login
          localStorage.clear();
          window.location.href = '/login';
        }
      } else {
        localStorage.clear();
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;