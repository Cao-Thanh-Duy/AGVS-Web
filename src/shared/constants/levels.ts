import type { Schema } from '@/types/api';

export type ProficiencyLevel = NonNullable<Schema<'ProficiencyLevel'>>;
export type LevelCounts = Schema<'LevelCounts'>;
export type TimeRating = NonNullable<Schema<'TimeRating'>>;

/** Xếp loại trình độ (hội đồng 12/12, contract.56 / .66): theo điểm, mốc ở W-06; thời gian xếp riêng (TIME_LABELS). */
export const LEVEL_LABELS: Record<ProficiencyLevel, string> = {
  EXCELLENT: 'Giỏi',
  GOOD: 'Khá',
  AVERAGE: 'Trung bình',
  NEEDS_PRACTICE: 'Cần luyện thêm',
};

/** Xếp loại thời gian so với thời gian ước tính (contract.66, Hoàng 19/12): riêng với xếp loại điểm. */
export const TIME_LABELS: Record<TimeRating, string> = {
  FAST: 'Nhanh',
  ON_TIME: 'Đúng giờ',
  SLOW: 'Chậm',
};
