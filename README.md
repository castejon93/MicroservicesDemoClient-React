# Microservices Client

A React single-page application that serves as the frontend for a microservices-based backend. It communicates with all backend services through a single API Gateway and handles JWT authentication with automatic token refresh.

## Tech Stack

| Technology | Purpose |
|---|---|
| React 19 | UI framework |
| Vite | Build tool & dev server |
| React Router v7 | Client-side routing |
| TanStack React Query v5 | Server state & caching |
| Axios | HTTP client |
| Jest + React Testing Library | Unit testing |

## Prerequisites

- Node.js 18+
- The backend API Gateway running on `http://localhost:5000`

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will be available at `http://localhost:5173`.

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the Vite dev server with hot module replacement |
| `npm run build` | Build for production (output in `dist/`) |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint across all source files |
| `npm test` | Run the Jest unit test suite once |
| `npm run test:watch` | Run tests in watch mode (re-runs on file save) |
| `npm run test:coverage` | Run tests and generate a coverage report |

## Project Structure

```
src/
├── api/
│   ├── axiosInstance.js   # Axios instance with JWT request interceptor
│   │                      # and automatic token refresh on 401
│   ├── authApi.js         # Auth endpoints (login, register, logout, me)
│   └── productsApi.js     # Products CRUD endpoints
├── context/
│   └── AuthContext.jsx    # Global auth state (user, login, register, logout)
├── hooks/
│   ├── useAuth.js         # Convenience hook that reads from AuthContext
│   └── useProducts.js     # React Query hooks for all product operations
├── components/
│   └── ProtectedRoute.jsx # Redirects to /login if no authenticated user
├── pages/
│   ├── LoginPage.jsx      # Login form
│   ├── RegisterPage.jsx   # Registration form
│   └── ProductsPage.jsx   # Product list, create and delete (protected)
├── App.jsx                # Router setup, QueryClientProvider, AuthProvider
└── main.jsx               # Application entry point
```

## Routing

| Path | Page | Auth Required |
|---|---|---|
| `/login` | LoginPage | No |
| `/register` | RegisterPage | No |
| `/products` | ProductsPage | Yes |
| `/*` | Redirects to `/login` | — |

## Authentication Flow

1. User submits the login or registration form.
2. `AuthContext` calls the API and stores the `accessToken`, `refreshToken`, and `user` object in `localStorage`.
3. The Axios request interceptor reads `accessToken` from `localStorage` and attaches `Authorization: Bearer <token>` to every outgoing request.
4. If a request returns `401 Unauthorized`, the response interceptor automatically calls `POST /api/auth/refresh-token` to get new tokens and retries the original request.
5. If the refresh also fails, `localStorage` is cleared and the user is redirected to `/login`.

## API Gateway

All requests are sent to `http://localhost:5000`. The gateway routes them to the correct microservice:

| Prefix | Target Service |
|---|---|
| `/api/auth/*` | Auth Service |
| `/api/products/*` | Products Service |

## Testing

Tests are co-located with their source files (e.g. `authApi.test.js` lives next to `authApi.js`).

```bash
npm test
```

The test suite covers:

- **API layer** — verifies each function calls the correct endpoint with the correct payload
- **Axios interceptors** — verifies JWT attachment, 401 handling, and token refresh logic
- **AuthContext** — verifies login, register, and logout state transitions
- **useAuth hook** — verifies the context guard and value forwarding
- **useProducts hooks** — verifies React Query data fetching and error states
- **ProtectedRoute** — verifies redirect behaviour for authenticated and unauthenticated users
