import axios, { isAxiosError, type AxiosError } from 'axios';

import { env } from '@/shared/constants/env';
import type { Schema } from '@/types/api';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** true: 401 của request này không kích hoạt refresh (login, refresh, logout, đổi mật khẩu). */
    skipAuthRefresh?: boolean;
    /** Đánh dấu request đã được gửi lại sau refresh — không refresh lần hai. */
    _retried?: boolean;
  }
}

export type ApiError = Schema<'ErrorResponse'>;
export type TokenResponse = Schema<'TokenResponse'>;

/**
 * Axios instance dùng chung. Feature KHÔNG tự tạo axios/fetch riêng.
 * Gắn Bearer token; gặp 401 thì refresh (cookie agvs_rt) một lần rồi gửi lại; refresh hỏng → báo hết phiên.
 */
export const http = axios.create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

// Access token CHỈ ở bộ nhớ (Agent-Rules 01 §7): không localStorage / sessionStorage. Tải lại trang → refresh bằng cookie.
let accessToken: string | null = null;
let refreshing: Promise<TokenResponse> | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

/** Feature auth đăng ký: được gọi khi phiên hết hạn / bị thu hồi (refresh trả lỗi) để đưa về trang đăng nhập. */
export function onSessionExpired(handler: (() => void) | null) {
  sessionExpiredHandler = handler;
}

/**
 * Đổi refresh token (cookie agvs_rt, không body) lấy access token mới.
 * Gộp các lần gọi đồng thời thành MỘT request: refresh token xoay vòng, gửi lại token cũ bị Backend coi là bị đánh cắp
 * và thu hồi mọi phiên — nên tuyệt đối không để 2 request refresh chạy song song (StrictMode, nhiều request cùng 401).
 */
export function refreshSession(): Promise<TokenResponse> {
  refreshing ??= http
    .post<TokenResponse>('/auth/refresh', undefined, { withCredentials: true, skipAuthRefresh: true })
    .then(({ data }) => {
      setAccessToken(data.accessToken);
      return data;
    })
    .catch((error: unknown) => {
      setAccessToken(null);
      throw error;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

http.interceptors.request.use((config) => {
  if (accessToken && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return config;
});

http.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config;
  if (error.response?.status !== 401 || !config || config.skipAuthRefresh || config._retried) {
    throw error;
  }
  // Chưa từng đăng nhập (trang công khai) thì không có gì để refresh
  if (!accessToken) throw error;

  config._retried = true;
  // Request này gửi bằng token cũ nhưng trong lúc chờ đã có token mới (refresh do request khác) → gửi lại luôn,
  // không refresh thêm lần nữa
  const sentWith = config.headers.get('Authorization');
  if (sentWith && sentWith !== `Bearer ${accessToken}`) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
    return http(config);
  }
  try {
    const { accessToken: fresh } = await refreshSession();
    config.headers.set('Authorization', `Bearer ${fresh}`);
  } catch {
    sessionExpiredHandler?.();
    throw error;
  }
  return http(config);
});

/** Lấy ErrorResponse {code, message, details} từ lỗi axios; null nếu là lỗi mạng/timeout. */
export function toApiError(error: unknown): ApiError | null {
  if (isAxiosError<ApiError>(error) && error.response?.data?.code) return error.response.data;
  return null;
}

/** true khi không tới được máy chủ (mạng, timeout, proxy không có Backend → 5xx không có ErrorResponse). */
export function isNetworkError(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  const status = error.response?.status;
  return status === undefined || (status >= 500 && !toApiError(error));
}
