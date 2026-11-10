import type { Schema } from '@/types/api';

export type User = Schema<'User'>;
export type UserPage = Schema<'UserPage'>;
export type UserRole = Schema<'UserRole'>;
export type AccountStatus = Schema<'AccountStatus'>;
export type CreateUserRequest = Schema<'CreateUserRequest'>;
export type UpdateUserRequest = Schema<'UpdateUserRequest'>;
export type AssignRoleRequest = Schema<'AssignRoleRequest'>;
export type TemporaryPassword = Schema<'TemporaryPasswordResponse'>;
export type UserImportPreview = Schema<'UserImportPreview'>;
export type UserImportResult = Schema<'UserImportResult'>;

export interface UserFilters {
  page: number;
  pageSize: number;
  q?: string;
  role?: UserRole;
  status?: AccountStatus;
  sort?: string;
}

export const ROLES = [
  'ADMIN',
  'TRAINING_MANAGER',
  'INSTRUCTOR',
  'TRAINEE',
] as const satisfies readonly UserRole[];

export const STATUS_LABELS: Record<AccountStatus, string> = {
  ACTIVE: 'Đang hoạt động',
  INACTIVE: 'Đã vô hiệu',
};

/** Luật tài khoản dùng chung với Backend (SRS BR-04, BR-05). */
export const USERNAME_PATTERN = /^[A-Za-z0-9._]+$/;
export const PASSWORD_MESSAGE = 'Mật khẩu phải có ít nhất 8 ký tự, gồm cả chữ và số.'; // MSG-24
export const IMPORT_MAX_MB = 5;
