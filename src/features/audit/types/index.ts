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
  RELEASE_TRASHED: 'Chuyển bản phát hành vào thùng rác',
  RELEASE_RESTORED: 'Khôi phục bản phát hành',
  RELEASE_PURGED: 'Xoá vĩnh viễn bản phát hành',
  MANUAL_UPLOADED: 'Tải lên giáo trình',
  MANUAL_VEHICLES_SAVED: 'Gán giáo trình cho xe',
  VEHICLE_SAVED: 'Lưu xe',
  VEHICLE_TRASHED: 'Chuyển xe / thiết bị vào thùng rác',
  VEHICLE_RESTORED: 'Khôi phục xe / thiết bị',
  VEHICLE_PURGED: 'Xoá vĩnh viễn xe / thiết bị',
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

/** Hành động Backend đã ghi nhưng enum AuditAction của hợp đồng chưa có (xem 03 "Cần chốt với Backend"). */
const EXTRA_ACTION_LABELS: Record<string, string> = {};

/** Mọi hành động lọc được ở W-14 (Backend nhận cả hành động hợp đồng chưa khai báo). */
export const FILTER_ACTIONS: readonly string[] = [
  ...Object.keys(ACTION_LABELS),
  ...Object.keys(EXTRA_ACTION_LABELS),
];

/** Tên hành động; mã lạ thì hiện nguyên mã thay vì để trống. */
export function actionLabel(action: string): string {
  return (ACTION_LABELS as Record<string, string>)[action] ?? EXTRA_ACTION_LABELS[action] ?? action;
}

/** Tên tiếng Việt của loại đối tượng trong nhật ký; mã lạ thì hiện nguyên mã. */
export const TARGET_LABELS: Record<string, string> = {
  USER: 'Tài khoản',
  CLASS: 'Lớp học',
  CLASS_EXERCISE: 'Bài giao',
  VEHICLE: 'Xe, thiết bị',
  EXERCISE: 'Bài tập',
  EXERCISE_VERSION: 'Phiên bản bài tập',
  WEATHER_PRESET: 'Thời tiết',
  SCENARIO: 'Kịch bản',
  CLIENT_RELEASE: 'Bản phát hành',
  SPEED_LIMIT: 'Giới hạn tốc độ',
  SCORE_RULE: 'Quy tắc chấm điểm',
  SESSION: 'Phiên tập',
  SYLLABUS: 'Giáo trình',
  RESULT: 'Kết quả học viên',
};
