import { LEVEL_LABELS, type LevelCounts, type ProficiencyLevel } from '@/shared/constants/levels';
import { cn } from '@/shared/utils/cn';

const TONES: Record<ProficiencyLevel, string> = {
  EXCELLENT: 'bg-success/12 text-success',
  GOOD: 'bg-info/12 text-info',
  AVERAGE: 'bg-muted text-foreground',
  NEEDS_PRACTICE: 'bg-destructive/10 text-destructive',
};

const pct = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 0 });

/** Nhãn xếp loại; null = chưa xếp loại (chưa làm đủ bài, hoặc phiên không có thời gian). */
export function LevelBadge({
  level,
  timePct,
  className,
}: {
  level: ProficiencyLevel | null | undefined;
  timePct?: number | null;
  className?: string;
}) {
  const time = timePct == null ? '' : `${pct(timePct)}% thời gian ước tính`;
  if (!level)
    return (
      <span className={cn('text-xs text-muted-foreground', className)} title={time || undefined}>
        Chưa xếp loại
      </span>
    );
  return (
    <span
      title={time || undefined}
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        TONES[level],
        className,
      )}
    >
      {LEVEL_LABELS[level]}
      {time ? <span className="sr-only"> · {time}</span> : null}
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
