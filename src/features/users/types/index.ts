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

/**
 * Vai trò chọn được khi tạo tài khoản / đổi vai trò. Không có ADMIN: Backend từ chối tạo thêm Quản trị viên (BE-ADMIN 27/11),
 * tài khoản Quản trị viên chỉ có từ khởi tạo hệ thống. `ROLES` vẫn đủ 4 vai trò cho bộ lọc danh sách.
 */
export const ASSIGNABLE_ROLES = ROLES.filter((r) => r !== 'ADMIN') as [
  'TRAINING_MANAGER',
  'INSTRUCTOR',
  'TRAINEE',
];

export const STATUS_LABELS: Record<AccountStatus, string> = {
  ACTIVE: 'Đang hoạt động',
  INACTIVE: 'Đã vô hiệu',
};

/**
 * Luật tài khoản dùng chung với Backend (SRS BR-04, BR-05). Tên đăng nhập dạng AGVS.CT-Duy (Duy 27/11): có dấu gạch ngang, giữ chữ hoa,
 * đăng nhập không phân biệt hoa thường.
 */
export const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;
export const USERNAME_RULE = 'Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới và gạch ngang.';
export const PASSWORD_MESSAGE = 'Mật khẩu phải có ít nhất 8 ký tự, gồm cả chữ và số.'; // MSG-24
export const IMPORT_MAX_MB = 5;
