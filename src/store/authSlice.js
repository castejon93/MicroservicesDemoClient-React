// src/store/authSlice.js
// A "slice" owns one piece of global state.
// createSlice() generates:
//   - action creators  (authSlice.actions.loginSuccess, etc.)
//   - a reducer        (authSlice.reducer)
// createAsyncThunk() handles the async API calls (login, register, logout).

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { loginUser, registerUser, logoutUser } from '../api/authApi';

// ---------------------------------------------------------------------------
// ASYNC THUNKS
// ---------------------------------------------------------------------------
// createAsyncThunk(typePrefix, payloadCreator)
//   typePrefix   → base name for the three auto-generated action types:
//                  'auth/login/pending', 'auth/login/fulfilled', 'auth/login/rejected'
//   payloadCreator → async function that returns the resolved value (becomes action.payload)
//                    OR throws to trigger the rejected action
// ---------------------------------------------------------------------------

// login thunk
// Dispatching this thunk from a component: dispatch(loginThunk({ emailOrUsername, password }))
export const loginThunk = createAsyncThunk(
  'auth/login',
  async ({ emailOrUsername, password }, { rejectWithValue }) => {
    try {
      const { data } = await loginUser({ emailOrUsername, password });

      if (data.success) {
        // Persist tokens for the axios interceptor (same as before)
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        localStorage.setItem('user', JSON.stringify(data.user));
        // Whatever we return here becomes action.payload in the fulfilled reducer
        return data.user;
      } else {
        // rejectWithValue() makes this trigger the rejected action instead of fulfilled
        // The value passed becomes action.payload in the rejected reducer
        return rejectWithValue(data.message);
      }
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Login failed');
    }
  }
);

// register thunk
export const registerThunk = createAsyncThunk(
  'auth/register',
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await registerUser(formData);

      if (data.success) {
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        localStorage.setItem('user', JSON.stringify(data.user));
        return data.user; // → fulfilled payload
      } else {
        return rejectWithValue(data.message);
      }
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Registration failed');
    }
  }
);

// logout thunk
export const logoutThunk = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await logoutUser(); // Server-side token revocation
    } catch {
      // Even if the server call fails, clear local state
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    }
  }
);

// ---------------------------------------------------------------------------
// SLICE
// ---------------------------------------------------------------------------

const authSlice = createSlice({
  name: 'auth', // Prefix for all generated action types: 'auth/...'

  // initialState runs once when the store is created.
  // We rehydrate user from localStorage so the user stays logged in
  // after a page refresh — same behaviour as the previous useState initializer.
  initialState: {
    user: (() => {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    })(),
    loading: false,
    error: null,
  },

  // reducers: synchronous state changes (no API calls here)
  // Each key becomes an action creator: authSlice.actions.clearError()
  reducers: {
    // Allows components to clear the error message (e.g. when navigating away)
    clearError(state) {
      // RTK uses Immer under the hood — you CAN mutate state directly here.
      // Immer converts the mutation into an immutable update automatically.
      state.error = null;
    },
  },

  // extraReducers: handles actions from createAsyncThunk (not defined in reducers above)
  // builder.addCase(actionCreator, reducer) wires each lifecycle action to state updates
  extraReducers: (builder) => {
    // ----- login -----
    builder
      .addCase(loginThunk.pending, (state) => {
        // User submitted the form — show loading state
        state.loading = true;
        state.error = null;
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        // action.payload = data.user returned from the thunk
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(loginThunk.rejected, (state, action) => {
        // action.payload = value passed to rejectWithValue()
        state.loading = false;
        state.error = action.payload;
      });

    // ----- register -----
    builder
      .addCase(registerThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(registerThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // ----- logout -----
    builder
      .addCase(logoutThunk.pending, (state) => {
        state.loading = true;
      })
      .addCase(logoutThunk.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.error = null;
      })
      .addCase(logoutThunk.rejected, (state) => {
        // Logout error is rare — still clear the user
        state.loading = false;
        state.user = null;
      });
  },
});

// Export the synchronous action creator
export const { clearError } = authSlice.actions;

// Export the reducer — consumed by configureStore in store/index.js
export default authSlice.reducer;