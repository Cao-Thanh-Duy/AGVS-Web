import { http, refreshSession, setAccessToken, type TokenResponse } from '@/api/client';

import type { ChangePasswordRequest, LoginCredentials, LoginRequest, UserProfile } from '../types';

// Nhóm /auth cần withCredentials để trình duyệt gửi / nhận cookie agvs_rt (Path=/api/v1/auth)
const authConfig = { withCredentials: true, skipAuthRefresh: true } as const;

export const authKeys = {
  me: ['auth', 'me'] as const,
};

export async function login(credentials: LoginCredentials): Promise<TokenResponse> {
  const body: LoginRequest = { ...credentials, client: 'portal', rememberMe: false };
  const { data } = await http.post<TokenResponse>('/auth/login', body, authConfig);
  setAccessToken(data.accessToken);
  return data;
}

/** Khôi phục phiên khi tải lại trang: access token không lưu ở đâu cả, chỉ có cookie refresh. */
export function restoreSession(): Promise<TokenResponse> {
  return refreshSession();
}

export async function logout(): Promise<void> {
  try {
    await http.post('/auth/logout', undefined, authConfig);
  } finally {
    setAccessToken(null);
  }
}

/**
 * P-13 đổi mật khẩu: Backend thu hồi mọi token khác và trả cặp token mới cho chính phiên này (Portal: refresh trong
 * cookie). skipAuthRefresh vì 401 ở đây nghĩa là sai mật khẩu hiện tại (AUTH_INVALID), không phải hết phiên.
 */
export async function changePassword(body: ChangePasswordRequest): Promise<TokenResponse> {
  const { data } = await http.put<TokenResponse>('/me/password', body, authConfig);
  setAccessToken(data.accessToken);
  return data;
}

export async function getMe(): Promise<UserProfile> {
  const { data } = await http.get<UserProfile>('/me');
  return data;
}
