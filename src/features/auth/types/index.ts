import type { Schema } from '@/types/api';

export type UserProfile = Schema<'UserProfile'>;
export type UserRole = Schema<'UserRole'>;
export type LoginRequest = Schema<'LoginRequest'>;
export type ChangePasswordRequest = Schema<'ChangePasswordRequest'>;
/** Portal luôn gửi client = "portal"; rememberMe chỉ dành cho Launcher (BR-44). */
export type LoginCredentials = Pick<LoginRequest, 'username' | 'password'>;

/** Vai trò vào được Portal (PORTAL_ACCESS, SRS Table 7). TRAINEE chỉ dùng Launcher + Unity. */
export const PORTAL_ROLES = [
  'ADMIN',
  'TRAINING_MANAGER',
  'INSTRUCTOR',
] as const satisfies readonly UserRole[];

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Quản trị viên',
  TRAINING_MANAGER: 'Quản lý đào tạo',
  INSTRUCTOR: 'Giảng viên',
  TRAINEE: 'Học viên',
};

/** Lý do đang ở trạng thái chưa đăng nhập — trang đăng nhập hiện thông báo tương ứng. */
export type SignedOutReason = 'expired' | 'roleNotAllowed' | 'loggedOut';

export type AuthState =
  | { status: 'checking'; user: null }
  | { status: 'authenticated'; user: UserProfile }
  | { status: 'anonymous'; user: null; reason?: SignedOutReason };
