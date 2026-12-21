import { ArrowRight, ChevronLeft, ChevronRight, ClipboardCheck, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/features/portal';
import { FilterPills } from '@/shared/components/FilterPills';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDateTime } from '@/shared/utils/format';

import { useReviewQueue } from '../api/exercisesApi';

/**
 * W-09 Review Queue (SRS 3.6.4): hàng chờ, mặc định bài chờ lâu nhất ở trên, chọn được mới nhất trước. Bấm Xem xét mở P-10 ở màn riêng cùng bố cục xem bài tập
 * (sơ đồ giai đoạn, xem trước, tham chiếu giáo trình) — Duy 27/11.
 */
const ORDER_OPTIONS = [
  { value: 'oldest', label: 'Cũ nhất trước' },
  { value: 'newest', label: 'Mới nhất trước' },
] as const;

export function ReviewsPage() {
  const [page, setPage] = useState(1);
  // Duy 21/12: chọn được bài mới nộp lên đầu; mặc định vẫn cũ nhất trước (bài chờ lâu được xem trước)
  const [order, setOrder] = useState<(typeof ORDER_OPTIONS)[number]['value']>('oldest');
  const queue = useReviewQueue(page, order === 'newest');
  const items = queue.data?.items ?? [];
  const pageCount = queue.data ? Math.max(1, Math.ceil(queue.data.total / queue.data.pageSize)) : 1;

  return (
    <>
      <PageHeader
        title="Duyệt bài tập"
        description="Các bài giảng viên đã nộp. Mở từng bài để xem sơ đồ giai đoạn rồi duyệt hoặc trả lại."
      />
      <section
        aria-labelledby="queue-title"
        className="grid content-start gap-3 rounded-3xl border border-border bg-card p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 id="queue-title" className="text-lg font-semibold">
            Chờ duyệt
            {queue.data ? (
              <span className="ml-2 text-sm font-normal text-muted-foreground">{queue.data.total} bài</span>
            ) : null}
          </h2>
          <FilterPills
            label="Thứ tự"
            options={ORDER_OPTIONS}
            value={order}
            onChange={(v) => {
              setOrder(v);
              setPage(1);
            }}
          />
        </div>
        {queue.isPending ? (
          <p className="flex items-center gap-2 px-1 py-6 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải…
          </p>
        ) : queue.isError ? (
          <p className="px-1 py-6 text-sm text-destructive">{describeApiError(queue.error)}</p>
        ) : items.length === 0 ? (
          <div className="grid justify-items-center gap-3 py-14 text-center text-sm text-muted-foreground">
            <span className="grid size-12 place-items-center rounded-full bg-muted">
              <ClipboardCheck className="size-5" aria-hidden />
            </span>
            Không có bài nào đang chờ duyệt.
          </div>
        ) : (
          <ul className="grid gap-2">
            {items.map((v) => (
              <li key={v.id}>
                <Link
                  to={`${ROUTES.reviews}/${v.id}`}
                  className="group flex items-center gap-4 rounded-2xl border border-border p-3 pr-4 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="grid size-12 flex-none place-items-center rounded-xl bg-primary text-xs font-extrabold text-primary-foreground">
                    v{v.versionNumber}
                  </span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="truncate font-semibold">{v.exerciseName ?? 'Bài tập'}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      Tác giả {v.authorUsername ?? '—'}
                      {v.submittedAt ? ` · nộp ${formatDateTime(v.submittedAt)}` : ''}
                    </span>
                  </span>
                  <span className="inline-flex flex-none items-center gap-1.5 text-sm font-medium">
                    Xem xét
                    <ArrowRight
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </span>
                </Link>
              </li>
            ))}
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
    </>
  );
}
