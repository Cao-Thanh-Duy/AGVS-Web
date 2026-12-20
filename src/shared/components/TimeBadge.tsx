import { TIME_LABELS, type TimeRating } from '@/shared/constants/levels';
import { cn } from '@/shared/utils/cn';

const TIME_TONES: Record<TimeRating, string> = {
  FAST: 'text-success',
  ON_TIME: 'text-foreground',
  SLOW: 'text-destructive',
};

const pct = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 0 });

/** Thời gian so với thời gian ước tính: "Nhanh · 49%"; không có thời gian thì "—". Duy 20/12: bỏ xếp loại Giỏi / Khá. */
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
