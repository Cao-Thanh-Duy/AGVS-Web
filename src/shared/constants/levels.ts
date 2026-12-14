import type { Schema } from '@/types/api';

export type ProficiencyLevel = NonNullable<Schema<'ProficiencyLevel'>>;
export type LevelCounts = Schema<'LevelCounts'>;

/** Xếp loại trình độ (hội đồng 12/12, contract.56): theo điểm và thời gian làm so với ước tính, mốc ở W-06. */
export const LEVEL_LABELS: Record<ProficiencyLevel, string> = {
  EXCELLENT: 'Giỏi',
  GOOD: 'Khá',
  AVERAGE: 'Trung bình',
  NEEDS_PRACTICE: 'Cần luyện thêm',
};
