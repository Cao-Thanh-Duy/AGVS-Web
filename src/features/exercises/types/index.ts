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
  /** Backend: `code` = thứ tự như thẻ S-09 Unity (bài học → định sẵn → tự soạn, F4D trước F16D, theo số); `-updatedAt` mặc định cũ. */
  sort?: string;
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
  STEP_SEQUENCE: 'Hoàn thành mọi bước của kịch bản',
  ROUTE_FOLLOWED: 'Đi đúng tuyến',
  FINAL_POSITION: 'Dừng đúng vị trí cuối',
  SAFETY_CONDITION: 'Dừng hẳn, gài phanh tay khi kết thúc',
  WITHIN_TIME_LIMIT: 'Không quá thời gian cả bài',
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

// Tham chiếu giáo trình (contract.18): kiểu ở feature manuals, P-10 dùng lại
export type {
  ExerciseReference,
  ExerciseReferences,
  Manual,
  ManualBox,
  ManualReferenceGroup,
  ReferenceUse,
  ReferenceUseKind,
} from '@/features/manuals';
export { USE_KIND_LABELS } from '@/features/manuals';
