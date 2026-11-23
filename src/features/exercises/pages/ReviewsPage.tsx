import { ChevronLeft, ChevronRight, ClipboardCheck, LoaderCircle } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/features/portal';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';

import { useReviewQueue } from '../api/exercisesApi';
import { ReviewPanel } from '../components/ReviewPanel';
import type { ExerciseVersionSummary } from '../types';

/**
 * W-09 Review Queue (SRS 3.6.4) dạng hai cột (Portal v2): trái là hàng chờ (cũ nhất trên cùng), phải là P-10 của bài đang chọn.
 * Màn hẹp: hai cột xếp chồng, chọn bài thì cuộn tới phần xem xét.
 */
export function ReviewsPage() {
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const queue = useReviewQueue(page);
  const items = queue.data?.items ?? [];
  // bài vừa duyệt rời hàng chờ thì tự chọn bài kế tiếp
  const selected: ExerciseVersionSummary | undefined =
    items.find((v) => v.id === selectedId) ?? (selectedId === null ? items[0] : undefined);
  const pageCount = queue.data ? Math.max(1, Math.ceil(queue.data.total / queue.data.pageSize)) : 1;

  return (
    <>
      <PageHeader
        screen="W-09"
        title="Duyệt bài tập"
        description="Các bài giảng viên đã nộp, bài chờ lâu nhất ở trên cùng."
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(17rem,0.8fr)_minmax(0,1.6fr)]">
        <section
          aria-labelledby="queue-title"
          className="grid content-start gap-2 rounded-3xl border border-border bg-card p-4"
        >
          <div className="flex items-baseline justify-between gap-2 px-1">
            <h2 id="queue-title" className="text-lg font-semibold">
              Chờ duyệt
            </h2>
            <span className="text-xs text-muted-foreground">
              {queue.data ? `${queue.data.total} bài · cũ nhất ở trên` : ''}
            </span>
          </div>
          {queue.isPending ? (
            <p className="flex items-center gap-2 px-1 py-6 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải…
            </p>
          ) : queue.isError ? (
            <p className="px-1 py-6 text-sm text-destructive">{describeApiError(queue.error)}</p>
          ) : items.length === 0 ? (
            <p className="px-1 py-6 text-sm text-muted-foreground">Không có bài nào đang chờ duyệt.</p>
          ) : (
            <ul className="grid gap-1">
              {items.map((v) => {
                const on = v.id === selected?.id;
                return (
                  <li key={v.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setSelectedId(v.id);
                        document.getElementById('review-panel')?.scrollIntoView({ block: 'nearest' });
                      }}
                      className={cn(
                        'flex w-full cursor-pointer items-center gap-3 rounded-2xl p-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                        on ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
                      )}
                    >
                      <span
                        className={cn(
                          'grid size-11 flex-none place-items-center rounded-xl text-xs font-extrabold',
                          on ? 'bg-primary-foreground/15' : 'bg-muted',
                        )}
                      >
                        v{v.versionNumber}
                      </span>
                      <span className="grid min-w-0 gap-0.5">
                        <span className="truncate text-sm font-semibold">{v.exerciseName ?? 'Bài tập'}</span>
                        <span className={cn('truncate text-xs', on ? 'opacity-75' : 'text-muted-foreground')}>
                          {v.authorUsername ?? '—'}
                          {v.submittedAt ? ` · ${formatDateTime(v.submittedAt)}` : ''}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {pageCount > 1 ? (
            <div className="flex items-center justify-between gap-2 px-1 pt-1 text-xs text-muted-foreground">
              <span>
                Trang {page} / {pageCount}
              </span>
              <span className="flex gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  aria-label="Trang trước"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft aria-hidden />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  aria-label="Trang sau"
                  disabled={page >= pageCount}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight aria-hidden />
                </Button>
              </span>
            </div>
          ) : null}
        </section>

        <section
          id="review-panel"
          aria-label="Xem xét bài tập"
          className="grid min-w-0 gap-4 rounded-3xl border border-border bg-card p-5 sm:p-6"
        >
          {selected ? (
            <ReviewPanel item={selected} onClose={() => setSelectedId(null)} />
          ) : (
            <div className="grid justify-items-center gap-3 py-16 text-center text-sm text-muted-foreground">
              <span className="grid size-12 place-items-center rounded-full bg-muted">
                <ClipboardCheck className="size-5" aria-hidden />
              </span>
              {queue.isPending ? 'Đang tải…' : 'Chọn một bài ở hàng chờ để xem xét.'}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
