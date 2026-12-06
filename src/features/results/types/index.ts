import type { Schema } from '@/types/api';

export type TraineeResult = Schema<'TraineeResult'>;
export type TraineeResultPage = Schema<'TraineeResultPage'>;
export type ResultSummary = Schema<'ResultSummary'>;
export type InProgressSession = Schema<'InProgressSession'>;
export type SessionDetail = Schema<'SessionDetail'>;
export type SessionSummary = Schema<'SessionSummary'>;
export type SessionViolation = Schema<'SessionViolation'>;
export type SessionAttempt = Schema<'SessionAttempt'>;
export type TelemetrySample = Schema<'TelemetrySample'>;
export type EnrollmentStatus = Schema<'EnrollmentStatus'>;
export type SessionMode = Schema<'SessionMode'>;
export type SessionOutcome = Schema<'SessionOutcome'>;
export type Severity = Schema<'Severity'>;

/** Nguồn kết quả W-12: CLASS = chỉ bài giao qua lớp, SELF = chỉ tự luyện ngoài lớp (Học quy trình, Luyện tập); bỏ trống = cả hai. */
export type ResultSource = 'CLASS' | 'SELF';

export interface ResultFilters {
  classId?: string;
  source?: ResultSource;
  traineeId?: string;
  exerciseId?: string;
  outcome?: EnrollmentStatus;
  from?: string;
  to?: string;
}

/** Cột Lớp của dòng tự luyện ngoài lớp; ô Lớp của bộ lọc dùng cùng chữ. */
export const SELF_PRACTICE_LABEL = 'Tự luyện (ngoài lớp)';

/** Loại lượt tự luyện hiện dưới tên bài (dòng bài giao không có nhãn). */
export const SELF_KIND_LABELS: Partial<Record<TraineeResult['kind'], string>> = {
  LEARN: 'Học quy trình',
  PRACTICE: 'Luyện tập',
};

export const ENROLLMENT_LABELS: Record<EnrollmentStatus, string> = {
  NOT_STARTED: 'Chưa làm',
  PASSED: 'Đạt',
  NOT_PASSED: 'Chưa đạt',
  COMPLETED: 'Hoàn thành',
};

export const MODE_LABELS: Record<SessionMode, string> = {
  LEARN: 'Học',
  PRACTICE: 'Luyện tập',
  ASSIGNED: 'Bài giao',
  TEST_RUN: 'Chạy thử',
  DEMO: 'Trình diễn',
};

export const OUTCOME_LABELS: Record<SessionOutcome, string> = {
  IN_PROGRESS: 'Đang tập',
  PASSED: 'Đạt',
  FAILED: 'Chưa đạt',
  ABORTED: 'Bị ngắt',
  COMPLETED: 'Hoàn thành',
};

export { SEVERITY_LABELS } from '@/features/simulation-settings';
