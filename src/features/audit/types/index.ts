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
  RELEASE_ROLLED_BACK: 'Thu hồi bản phát hành',
  VEHICLE_SAVED: 'Lưu xe',
  SCENARIO_SAVED: 'Lưu kịch bản',
  PRESET_SAVED: 'Lưu thời tiết',
  SCORING_RULE_CHANGED: 'Đổi quy tắc chấm điểm',
  SPEED_LIMIT_CHANGED: 'Đổi giới hạn tốc độ',
  EXERCISE_SAVED: 'Lưu bài tập',
  EXERCISE_DELETED: 'Xoá bài nháp',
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

/** Tên tiếng Việt của loại đối tượng trong nhật ký; mã lạ thì hiện nguyên mã. */
export const TARGET_LABELS: Record<string, string> = {
  USER: 'Tài khoản',
  CLASS: 'Lớp học',
  CLASS_EXERCISE: 'Bài giao',
  VEHICLE: 'Phương tiện',
  EXERCISE: 'Bài tập',
  EXERCISE_VERSION: 'Phiên bản bài tập',
  WEATHER_PRESET: 'Thời tiết',
  SCENARIO: 'Kịch bản',
  CLIENT_RELEASE: 'Bản phát hành',
  SPEED_LIMIT: 'Giới hạn tốc độ',
  SCORE_RULE: 'Quy tắc chấm điểm',
  SESSION: 'Phiên tập',
  RESULT: 'Kết quả học viên',
};
