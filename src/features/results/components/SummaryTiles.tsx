import { MISTAKE_LABELS } from '@/features/simulation-settings';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useResultSummary } from '../api/resultsApi';
import type { ResultFilters } from '../types';

/** Ô tổng hợp của W-12: số học viên, điểm trung bình, tỉ lệ đạt theo bài, lỗi hay gặp. */
export function SummaryTiles({ filters }: { filters: ResultFilters }) {
  const summary = useResultSummary(filters);
  if (summary.isPending) return <StateBox>Đang tải tổng hợp…</StateBox>;
  if (summary.isError) return <StateBox tone="error">{describeApiError(summary.error)}</StateBox>;
  const s = summary.data;
  return (
    <div className="mb-6 grid gap-3 md:grid-cols-4" aria-label="Tổng hợp kết quả">
      <Tile label="Học viên" value={String(s.traineeCount)} />
      <Tile
        label="Điểm trung bình"
        value={s.averageScore === null ? '—' : s.averageScore.toFixed(1)}
        hint="trung bình điểm cao nhất"
      />
      <div className="rounded-lg border p-4">
        <p className="mb-2 text-xs text-muted-foreground">Tỉ lệ đạt theo bài</p>
        {s.passRateByExercise.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có dữ liệu.</p>
        ) : (
          <ul className="grid gap-1 text-sm">
            {s.passRateByExercise.map((x) => (
              <li key={x.exerciseId} className="flex justify-between gap-2">
                <span className="truncate">{x.exerciseName}</span>
                <span className="font-mono">{Math.round(x.passRate * 100)}%</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="rounded-lg border p-4">
        <p className="mb-2 text-xs text-muted-foreground">Lỗi hay gặp</p>
        {s.frequentMistakes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có lỗi nào.</p>
        ) : (
          <ul className="grid gap-1 text-sm">
            {s.frequentMistakes.map((m) => (
              <li key={m.mistakeType} className="flex justify-between gap-2">
                <span className="truncate">{MISTAKE_LABELS[m.mistakeType]}</span>
                <span className="font-mono">{m.count}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
