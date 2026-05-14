// src/store/index.js
// configureStore() creates the Redux store.
// It wraps the original createStore() with better defaults:
//   - Combines reducers automatically
//   - Adds redux-thunk middleware (needed for async thunks)
//   - Enables Redux DevTools Extension in development

import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';

const store = configureStore({
  reducer: {
    // The key 'auth' determines the state shape:
    // store.getState() → { auth: { user, loading, error } }
    // useSelector(state => state.auth.user) reads from here
    auth: authReducer,

    // If you add more slices later (e.g. a UI slice for modals):
    // ui: uiReducer,
  },
});

export default store;