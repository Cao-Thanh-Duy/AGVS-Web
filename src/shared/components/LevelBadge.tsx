import {
  LEVEL_LABELS,
  TIME_LABELS,
  type LevelCounts,
  type ProficiencyLevel,
  type TimeRating,
} from '@/shared/constants/levels';
import { cn } from '@/shared/utils/cn';

const TONES: Record<ProficiencyLevel, string> = {
  EXCELLENT: 'bg-success/12 text-success',
  GOOD: 'bg-info/12 text-info',
  AVERAGE: 'bg-muted text-foreground',
  NEEDS_PRACTICE: 'bg-destructive/10 text-destructive',
};

const TIME_TONES: Record<TimeRating, string> = {
  FAST: 'text-success',
  ON_TIME: 'text-foreground',
  SLOW: 'text-destructive',
};

const pct = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 0 });

/** Nhãn xếp loại theo điểm (contract.66: thời gian xếp riêng ở TimeBadge); null = chưa có điểm. */
export function LevelBadge({
  level,
  className,
}: {
  level: ProficiencyLevel | null | undefined;
  className?: string;
}) {
  if (!level) return <span className={cn('text-xs text-muted-foreground', className)}>Chưa xếp loại</span>;
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        TONES[level],
        className,
      )}
    >
      {LEVEL_LABELS[level]}
    </span>
  );
}

/** Xếp loại thời gian so với thời gian ước tính: "Nhanh · 49%"; không có thời gian thì "—". */
export function TimeBadge({
  rating,
  timePct,
  className,
}: {
  rating: TimeRating | null | undefined;
  timePct: number | null | undefined;
  className?: string;
}) {
  if (timePct == null) return <span className={cn('text-xs text-muted-foreground', className)}>—</span>;
  return (
    <span
      className={cn('text-xs whitespace-nowrap', className)}
      title={`${pct(timePct)}% thời gian ước tính`}
    >
      {rating ? <span className={cn('font-semibold', TIME_TONES[rating])}>{TIME_LABELS[rating]}</span> : null}
      <span className="text-muted-foreground">
        {rating ? ' · ' : ''}
        {pct(timePct)}%
      </span>
    </span>
  );
}

/** Một dòng số học viên theo xếp loại: "Giỏi 3 · Khá 5 · …". */
export function LevelCountsLine({ counts }: { counts: LevelCounts }) {
  const items: [string, number, string][] = [
    [LEVEL_LABELS.EXCELLENT, counts.excellent, 'text-success'],
    [LEVEL_LABELS.GOOD, counts.good, 'text-info'],
    [LEVEL_LABELS.AVERAGE, counts.average, ''],
    [LEVEL_LABELS.NEEDS_PRACTICE, counts.needsPractice, 'text-destructive'],
    ['Chưa xếp loại', counts.unrated, 'text-muted-foreground'],
  ];
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
      {items.map(([label, n, tone]) => (
        <span key={label} className={tone}>
          {label} <span className="font-mono font-semibold">{n}</span>
        </span>
      ))}
    </span>
  );
}
