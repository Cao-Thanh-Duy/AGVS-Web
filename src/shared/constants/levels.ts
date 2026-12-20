import type { Schema } from '@/types/api';

export type TimeRating = NonNullable<Schema<'TimeRating'>>;

/** Thời gian so với thời gian ước tính (contract.66, Hoàng 19/12). Duy 20/12: bỏ xếp loại Giỏi / Khá / Trung bình. */
export const TIME_LABELS: Record<TimeRating, string> = {
  FAST: 'Nhanh',
  ON_TIME: 'Đúng giờ',
  SLOW: 'Chậm',
};
