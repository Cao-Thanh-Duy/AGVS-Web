import type { Schema } from '@/types/api';

export type AuditLogEntry = Schema<'AuditLogEntry'>;
export type AuditLogPage = Schema<'AuditLogPage'>;
export type AuditAction = Schema<'AuditAction'>;

export interface AuditFilters {
  userId?: string;
  action?: AuditAction;
  targetType?: string;
  from?: string;
  to?: string;
}

export const ACTION_LABELS: Record<AuditAction, string> = {
  LOGIN: 'Đăng nhập',
  LOGOUT: 'Đăng xuất',
  PASSWORD_CHANGED: 'Đổi mật khẩu',
  PASSWORD_RESET: 'Cấp mật khẩu tạm',
  USER_CREATED: 'Tạo tài khoản',
  USER_UPDATED: 'Sửa tài khoản',
  USER_DEACTIVATED: 'Vô hiệu hoá tài khoản',
  ROLE_ASSIGNED: 'Đổi vai trò',
  USERS_IMPORTED: 'Import người dùng',
  RELEASE_PUBLISHED: 'Đăng bản phát hành',
  RELEASE_ROLLED_BACK: 'Rollback bản phát hành',
  VEHICLE_SAVED: 'Lưu xe',
  SCENARIO_SAVED: 'Lưu kịch bản',
  PRESET_SAVED: 'Lưu thời tiết',
  SCORING_RULE_CHANGED: 'Đổi quy tắc chấm điểm',
  SPEED_LIMIT_CHANGED: 'Đổi giới hạn tốc độ',
  EXERCISE_SAVED: 'Lưu bài tập',
  EXERCISE_SUBMITTED: 'Nộp duyệt bài tập',
  EXERCISE_REVIEWED: 'Duyệt / trả lại bài tập',
  EXERCISE_PUBLISHED: 'Đăng bài tập',
  EXERCISE_WITHDRAWN: 'Rút bài tập',
  EXERCISE_RETIRED: 'Ngừng dùng bài tập',
  CLASS_SAVED: 'Lưu lớp',
  CLASS_JOINED: 'Vào lớp',
  EXERCISE_ASSIGNED: 'Giao bài',
  ASSIGNMENT_CANCELLED: 'Huỷ giao bài',
  RESULTS_EXPORTED: 'Xuất kết quả',
};
