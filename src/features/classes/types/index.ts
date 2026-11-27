import type { Schema } from '@/types/api';

export type TrainingClass = Schema<'TrainingClass'>;
export type ClassPage = Schema<'ClassPage'>;
export type ClassInput = Schema<'ClassInput'>;
export type ClassStatus = Schema<'ClassStatus'>;
export type ClassMember = Schema<'ClassMember'>;
export type AddMembersResult = Schema<'AddMembersResult'>;
export type Assignment = Schema<'Assignment'>;
export type AssignmentStatus = Schema<'AssignmentStatus'>;

export const CLASS_STATUS_LABELS: Record<ClassStatus, string> = {
  ACTIVE: 'Đang dùng',
  ARCHIVED: 'Đã kết thúc',
};

export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, string> = {
  OPEN: 'Đang mở',
  CANCELLED: 'Đã huỷ',
  CLOSED: 'Đã đóng',
};

/** Kết quả của học viên lớp với một bài giao (dòng W-12 lọc theo lớp + bài) — tab Bài đã giao ở W-11. */
export type AssignmentResult = Schema<'TraineeResult'>;
export type AssignmentResultPage = Schema<'TraineeResultPage'>;

export const RESULT_STATUS_LABELS: Record<AssignmentResult['status'], string> = {
  NOT_STARTED: 'Chưa làm',
  PASSED: 'Đạt',
  NOT_PASSED: 'Chưa đạt',
  COMPLETED: 'Hoàn thành',
};
