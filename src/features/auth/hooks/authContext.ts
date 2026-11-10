import { createContext } from 'react';

import type { AuthState, LoginCredentials, UserProfile } from '../types';

export interface AuthContextValue {
  state: AuthState;
  login: (body: LoginCredentials) => Promise<UserProfile>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
