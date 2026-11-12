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
  ARCHIVED: 'Đã lưu trữ',
};

export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, string> = {
  OPEN: 'Đang mở',
  CANCELLED: 'Đã huỷ',
  CLOSED: 'Đã đóng',
};
