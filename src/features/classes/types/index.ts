import type { Schema } from '@/types/api';

export type TrainingClass = Schema<'TrainingClass'>;
export type ClassPage = Schema<'ClassPage'>;
export type ClassInput = Schema<'ClassInput'>;
export type ClassStatus = Schema<'ClassStatus'>;
export type ClassMember = Schema<'ClassMember'>;
export type AddMembersResult = Schema<'AddMembersResult'>;
export type Assignment = Schema<'Assignment'>;
export type AssignmentStatus = Schema<'AssignmentStatus'>;
export type ScoringMethod = Schema<'ScoringMethod'>;
/** Tiến độ lớp: học viên × bài giao (contract.51). */
export type ClassProgress = Schema<'ClassProgress'>;
export type ProgressTrainee = Schema<'ProgressTrainee'>;
export type ProgressCell = Schema<'ProgressCell'>;

/** Tuỳ chọn bài giao (Duy 28/11, contract.34): maxAttempts null = không giới hạn; weight 1 – 10 (contract.56). */
export interface AssignmentOptions {
  maxAttempts: number | null;
  scoringMethod: ScoringMethod;
  allowLate: boolean;
  weight: number;
}

/** Cách lấy điểm khi học viên làm nhiều lượt — nhãn ngắn và câu giải thích. */
export const SCORING_METHODS: Record<ScoringMethod, { label: string; hint: string }> = {
  BEST: { label: 'Điểm cao nhất', hint: 'Lấy lượt có điểm cao nhất; đạt khi có một lượt đạt.' },
  LATEST: { label: 'Lượt gần nhất', hint: 'Lấy điểm và kết quả của lượt làm sau cùng.' },
  AVERAGE: {
    label: 'Trung bình các lượt',
    hint: 'Trung bình điểm các lượt; đạt khi trung bình từ ngưỡng đạt của bài trở lên.',
  },
  FIRST: { label: 'Lượt đầu tiên', hint: 'Chỉ tính lượt làm đầu tiên, các lượt sau để luyện thêm.' },
};

export const CLASS_STATUS_LABELS: Record<ClassStatus, string> = {
  PLANNED: 'Sắp mở',
  ACTIVE: 'Đang học',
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
