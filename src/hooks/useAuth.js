// src/hooks/useAuth.js
// Before: read from AuthContext via useContext
// After:  read from Redux store via useSelector + useDispatch

import { useSelector, useDispatch } from 'react-redux';
import { loginThunk, registerThunk, logoutThunk, clearError } from '../store/authSlice';

export function useAuth() {
  const dispatch = useDispatch();

  // useSelector reads a piece of state from the Redux store.
  // It re-renders the component only when the selected value changes.
  // state.auth maps to the 'auth' key defined in configureStore.
  const { user, loading, error } = useSelector((state) => state.auth);

  // Wrap each thunk in a plain async function so callers get the
  // unwrapped result value or a thrown error — same API as before.
  // dispatch(loginThunk(...)) returns a promise that resolves with the action.
  // .unwrap() extracts the fulfilled payload or throws on rejection.

  const login = async (emailOrUsername, password) => {
    try {
      // unwrap() throws if the thunk was rejected — we catch it below
      await dispatch(loginThunk({ emailOrUsername, password })).unwrap();
      return { success: true };
    } catch (errorMessage) {
      // errorMessage is the value passed to rejectWithValue()
      return { success: false, message: errorMessage };
    }
  };

  const register = async (formData) => {
    try {
      await dispatch(registerThunk(formData)).unwrap();
      return { success: true };
    } catch (errorMessage) {
      return { success: false, message: errorMessage };
    }
  };

  const logout = async () => {
    await dispatch(logoutThunk());
  };

  return { user, loading, error, login, register, logout, clearError: () => dispatch(clearError()) };
}