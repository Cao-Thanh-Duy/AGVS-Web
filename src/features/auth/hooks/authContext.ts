import { createContext } from 'react';

import type { AuthState, ChangePasswordRequest, LoginCredentials, UserProfile } from '../types';

export interface AuthContextValue {
  state: AuthState;
  login: (body: LoginCredentials) => Promise<UserProfile>;
  logout: () => Promise<void>;
  /** Đổi mật khẩu (P-13); thành công thì cập nhật hồ sơ (mustChangePassword = false). */
  changePassword: (body: ChangePasswordRequest) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
