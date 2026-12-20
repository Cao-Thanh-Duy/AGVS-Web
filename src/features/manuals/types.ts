import type { Schema } from '@/types/api';

// Tham chiếu giáo trình (contract.18)
export type ExerciseReferences = Schema<'ExerciseReferences'>;
export type ManualReferenceGroup = Schema<'ManualReferenceGroup'>;
export type ExerciseReference = Schema<'ExerciseReference'>;
export type ReferenceUse = Schema<'ReferenceUse'>;
export type ReferenceUseKind = Schema<'ReferenceUseKind'>;
export type ManualBox = Schema<'ManualBox'>;
export type Manual = Schema<'Manual'>;
export type ManualSummary = Schema<'ManualSummary'>;
export type ManualUploadPreview = Schema<'ManualUploadPreview'>;
export type ConfirmManualUploadRequest = Schema<'ConfirmManualUploadRequest'>;
export type ManualVehicle = Schema<'ManualVehicle'>;

export const USE_KIND_LABELS: Record<ReferenceUseKind, string> = {
  EXERCISE: 'Bài tập',
  STAGE: 'Kịch bản',
  STEP: 'Bước',
  RULE: 'Quy tắc chấm',
};
