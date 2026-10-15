import axios, { isAxiosError } from 'axios';

import { env } from '@/shared/constants/env';
import type { Schema } from '@/types/api';

/**
 * Axios instance dùng chung. Feature KHÔNG tự tạo axios/fetch riêng.
 * CB-2.2 sẽ thêm: gắn token, hàng đợi refresh khi 401, map lỗi → thông báo.
 */
export const http = axios.create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

export type ApiError = Schema<'ErrorResponse'>;

/** Lấy ErrorResponse {code, message, details} từ lỗi axios; null nếu là lỗi mạng/timeout. */
export function toApiError(error: unknown): ApiError | null {
  if (isAxiosError<ApiError>(error) && error.response?.data?.code) return error.response.data;
  return null;
}
