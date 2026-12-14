import { formatDate } from '@/shared/utils/format';
import type { Schema } from '@/types/api';

/** Khoá học (contract.53, nhận xét hội đồng 12/12): gom các lớp cùng đợt đào tạo, vd. K18. */
export type Course = Schema<'Course'>;
export type CourseInput = Schema<'CourseInput'>;
export type CourseStatus = Schema<'CourseStatus'>;
export type CourseReport = Schema<'CourseReport'>;
export type CourseReportClass = CourseReport['classes'][number];

export const COURSE_STATUS_LABELS: Record<CourseStatus, string> = {
  ACTIVE: 'Đang mở',
  ENDED: 'Đã kết thúc',
};

/** Mã của "Khoá chung" — lớp tạo trước khi có khoá học; không đổi mã được. */
export const DEFAULT_COURSE_CODE = 'CHUNG';

/** Khoảng thời gian của khoá, vd. "04/01/2027 – 26/03/2027"; không có ngày thì rỗng. */
export function courseSpan(c: Pick<Course, 'startsOn' | 'endsOn'>): string {
  if (!c.startsOn && !c.endsOn) return '';
  return `${c.startsOn ? formatDate(c.startsOn) : '…'} – ${c.endsOn ? formatDate(c.endsOn) : '…'}`;
}
