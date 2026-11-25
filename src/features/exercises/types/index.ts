import type { Schema } from '@/types/api';

export type ExerciseSummary = Schema<'ExerciseSummary'>;
export type ExercisePage = Schema<'ExercisePage'>;
export type ExerciseDetail = Schema<'ExerciseDetail'>;
export type ExerciseVersion = Schema<'ExerciseVersion'>;
export type ExerciseVersionSummary = Schema<'ExerciseVersionSummary'>;
export type ExerciseVersionPage = Schema<'ExerciseVersionPage'>;
export type ExerciseVersionInput = Schema<'ExerciseVersionInput'>;
export type ExerciseStageInput = Schema<'ExerciseStageInput'>;
export type ExerciseVersionStatus = Schema<'ExerciseVersionStatus'>;
export type ExerciseValidationResult = Schema<'ExerciseValidationResult'>;
export type EvaluationRule = Schema<'EvaluationRule'>;
export type CompletionCondition = Schema<'CompletionCondition'>;
export type Trigger = Schema<'Trigger'>;
export type TriggerKind = Schema<'TriggerKind'>;
export type FaultCode = Schema<'FaultCode'>;
export type Severity = Schema<'Severity'>;
export type TimeOfDay = Schema<'TimeOfDay'>;
export type ExercisePurpose = Schema<'ExercisePurpose'>;

export interface ExerciseFilters {
  page: number;
  pageSize: number;
  q?: string;
  vehicleId?: string;
  status?: ExerciseVersionStatus;
  purpose?: ExercisePurpose;
  mine?: boolean;
}

/** Loại bài: 19 bài học + 10 bài luyện tập định sẵn, còn lại là bài Instructor / Training Manager tự soạn. */
export const PURPOSE_LABELS: Record<ExercisePurpose, string> = {
  LEARN: 'Bài học',
  PRACTICE: 'Luyện tập',
  CUSTOM: 'Tự soạn',
};

export const STATUS_LABELS: Record<ExerciseVersionStatus, string> = {
  DRAFT: 'Bản nháp',
  PENDING: 'Chờ duyệt',
  READY: 'Sẵn sàng giao',
  PUBLISHED: 'Đã đăng',
  RETURNED: 'Bị trả lại',
  RETIRED: 'Ngừng dùng',
};

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = { DAY: 'Ban ngày', NIGHT: 'Ban đêm' };

export const ATTACHED_LABELS: Record<NonNullable<ExerciseStageInput['attachedAtStart']>, string> = {
  NONE: 'Không kéo gì',
  DOLLY: 'Dolly / rơ-moóc',
  TOWBAR: 'Cần kéo (towbar)',
  TOWBAR_AND_AIRCRAFT: 'Cần kéo + tàu bay',
};

// Nhãn 5 mức dùng chung với W-06 (thang suy từ điểm trừ, contract.21)
export { SEVERITY_LABELS } from '@/features/simulation-settings';

export const DETECTION_LABELS: Record<EvaluationRule['detectionMethod'], string> = {
  THRESHOLD: 'Vượt ngưỡng',
  DURATION: 'Kéo dài quá thời gian',
  ZONE: 'Ra ngoài vùng',
  STEP: 'Sai bước',
  CONTACT: 'Va chạm',
  REACTION_TIME: 'Thời gian phản ứng',
  POSITION: 'Sai vị trí',
};

export const CONDITION_LABELS: Record<CompletionCondition['type'], string> = {
  STEP_SEQUENCE: 'Đúng thứ tự các bước',
  ROUTE_FOLLOWED: 'Đi đúng tuyến',
  FINAL_POSITION: 'Dừng đúng vị trí cuối',
  SAFETY_CONDITION: 'Điều kiện an toàn',
  WITHIN_TIME_LIMIT: 'Trong thời gian cho phép',
};

export const FAULT_LABELS: Record<FaultCode, string> = {
  BRAKE_FAILURE: 'Hỏng phanh',
  OBSTACLE: 'Vật cản bất ngờ',
  WARNING_LIGHT: 'Đèn cảnh báo sáng',
  GROUND_CONTROL_STOP: 'Lệnh dừng từ mặt đất',
  TOWBAR_DISCONNECTED: 'Cần kéo bị tuột',
  SHEAR_PIN_SHEARED: 'Gãy chốt an toàn towbar',
  HEADSET_LOST: 'Mất liên lạc headset',
};

// Tham chiếu giáo trình (contract.18)
export type ExerciseReferences = Schema<'ExerciseReferences'>;
export type ManualReferenceGroup = Schema<'ManualReferenceGroup'>;
export type ExerciseReference = Schema<'ExerciseReference'>;
export type ReferenceUse = Schema<'ReferenceUse'>;
export type ReferenceUseKind = Schema<'ReferenceUseKind'>;
export type ManualBox = Schema<'ManualBox'>;
export type Manual = Schema<'Manual'>;

export const USE_KIND_LABELS: Record<ReferenceUseKind, string> = {
  EXERCISE: 'Bài tập',
  STAGE: 'Kịch bản',
  STEP: 'Bước',
  RULE: 'Quy tắc chấm',
};
