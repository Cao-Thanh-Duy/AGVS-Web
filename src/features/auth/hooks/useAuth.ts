import { useContext } from 'react';

import { AuthContext, type AuthContextValue } from './authContext';

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải nằm trong <AuthProvider>');
  return ctx;
}

/** Người dùng đã đăng nhập — chỉ dùng bên trong <RequireAuth>. */
export function useCurrentUser() {
  const { state } = useAuth();
  if (state.status !== 'authenticated') throw new Error('useCurrentUser phải nằm trong <RequireAuth>');
  return state.user;
}
