import type { Schema } from '@/types/api';

export type TraineeResult = Schema<'TraineeResult'>;
export type TraineeResultPage = Schema<'TraineeResultPage'>;
export type ResultSummary = Schema<'ResultSummary'>;
export type InProgressSession = Schema<'InProgressSession'>;
export type SessionDetail = Schema<'SessionDetail'>;
export type SessionSummary = Schema<'SessionSummary'>;
export type SessionViolation = Schema<'SessionViolation'>;
export type TelemetrySample = Schema<'TelemetrySample'>;
export type EnrollmentStatus = Schema<'EnrollmentStatus'>;
export type SessionMode = Schema<'SessionMode'>;
export type SessionOutcome = Schema<'SessionOutcome'>;
export type Severity = Schema<'Severity'>;

export interface ResultFilters {
  classId?: string;
  traineeId?: string;
  exerciseId?: string;
  outcome?: EnrollmentStatus;
  from?: string;
  to?: string;
}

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

export const SEVERITY_LABELS: Record<Severity, string> = {
  MINOR: 'Nhẹ',
  MAJOR: 'Nặng',
  CRITICAL: 'Nghiêm trọng',
};
