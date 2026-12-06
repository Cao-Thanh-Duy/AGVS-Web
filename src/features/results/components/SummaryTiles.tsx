import { useState } from 'react';

import { MISTAKE_LABELS } from '@/features/simulation-settings';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';

import { useResultSummary } from '../api/resultsApi';
import type { ResultFilters } from '../types';

/** Số dòng mỗi thẻ danh sách hiện sẵn; còn lại bấm "Xem tất cả". */
const PREVIEW_ROWS = 6;

/**
 * Tổng hợp W-12 (Duy 27/11: bản cũ 4 ô cùng hàng, danh sách tỉ lệ đạt dài kéo cả hàng, khó đọc):
 * hàng 1 là 4 ô số gọn; hàng 2 là 2 thẻ thanh ngang — tỉ lệ đạt theo bài (thấp nhất trước) và lỗi hay gặp.
 */
export function SummaryTiles({ filters }: { filters: ResultFilters }) {
  const summary = useResultSummary(filters);
  if (summary.isPending) return <StateBox>Đang tải tổng hợp…</StateBox>;
  if (summary.isError) return <StateBox tone="error">{describeApiError(summary.error)}</StateBox>;
  const s = summary.data;
  const rates = [...s.passRateByExercise].sort(
    (a, b) => a.passRate - b.passRate || a.exerciseName.localeCompare(b.exerciseName, 'vi'),
  );
  const overall = rates.length ? rates.reduce((sum, r) => sum + r.passRate, 0) / rates.length : null;
  const mistakes = [...s.frequentMistakes].sort((a, b) => b.count - a.count);
  const maxMistake = mistakes[0]?.count ?? 0;

  return (
    <section className="mb-6 grid gap-4" aria-label="Tổng hợp kết quả">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Tile ink label="Học viên" value={String(s.traineeCount)} />
        <Tile
          label="Điểm trung bình"
          value={s.averageScore === null ? '—' : s.averageScore.toFixed(1)}
          hint="Trung bình điểm cao nhất"
        />
        <Tile
          label="Tỉ lệ đạt chung"
          value={overall === null ? '—' : `${Math.round(overall * 100)}%`}
          hint="Trung bình các bài"
        />
        <Tile label="Bài có kết quả" value={String(rates.length)} hint="Bài đã có lượt làm" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <BarCard
          title="Tỉ lệ đạt theo bài"
          hint="Thấp nhất trước"
          empty="Chưa có bài nào có kết quả."
          rows={rates.map((r) => ({
            key: r.exerciseId,
            label: r.exerciseName,
            value: `${Math.round(r.passRate * 100)}%`,
            ratio: r.passRate,
            tone: r.passRate >= 0.5 ? 'ok' : r.passRate > 0 ? 'mid' : 'low',
          }))}
        />
        <BarCard
          title="Lỗi hay gặp"
          hint="Số lần mắc"
          empty="Chưa có lỗi nào."
          rows={mistakes.map((m) => ({
            key: m.mistakeType,
            label: MISTAKE_LABELS[m.mistakeType],
            value: String(m.count),
            ratio: maxMistake ? m.count / maxMistake : 0,
            tone: 'brand',
          }))}
        />
      </div>
    </section>
  );
}

function Tile({ label, value, hint, ink }: { label: string; value: string; hint?: string; ink?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-3xl px-5 py-4',
        ink ? 'bg-primary text-primary-foreground' : 'border border-border bg-card',
      )}
    >
      <p className={cn('text-[0.8125rem]', ink ? 'text-on-ink-muted' : 'text-muted-foreground')}>{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
      {hint ? (
        <p className={cn('mt-0.5 text-xs', ink ? 'text-on-ink-muted' : 'text-muted-foreground')}>{hint}</p>
      ) : null}
    </div>
  );
}

interface BarRow {
  key: string;
  label: string;
  value: string;
  ratio: number;
  tone: 'ok' | 'mid' | 'low' | 'brand';
}

const BAR_TONE: Record<BarRow['tone'], string> = {
  ok: 'bg-success',
  mid: 'bg-brand',
  low: 'bg-destructive',
  brand: 'bg-primary',
};

/** Thẻ danh sách thanh ngang: tên + số trên một dòng, thanh tỉ lệ bên dưới; dài thì thu gọn còn PREVIEW_ROWS dòng. */
function BarCard({
  title,
  hint,
  empty,
  rows,
}: {
  title: string;
  hint: string;
  empty: string;
  rows: BarRow[];
}) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, PREVIEW_ROWS);
  return (
    <div className="rounded-3xl border border-border bg-card p-5">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <>
          <ul className="grid gap-3">
            {shown.map((r) => (
              <li key={r.key} className="grid gap-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate" title={r.label}>
                    {r.label}
                  </span>
                  <span className="shrink-0 font-mono text-[0.8125rem] tabular-nums">{r.value}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div
                    className={cn('h-full rounded-full', BAR_TONE[r.tone])}
                    style={{ width: `${Math.max(r.ratio * 100, r.ratio > 0 ? 3 : 0)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          {rows.length > PREVIEW_ROWS ? (
            <button
              type="button"
              className="mt-4 text-sm font-medium underline-offset-4 hover:underline"
              onClick={() => setAll((v) => !v)}
            >
              {all ? 'Thu gọn' : `Xem tất cả (${rows.length})`}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
