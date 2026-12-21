import { ArrowRight, ChevronLeft, ChevronRight, ClipboardCheck, LoaderCircle, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/features/portal';
import { useVehicles } from '@/features/vehicles';
import { FilterPills } from '@/shared/components/FilterPills';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDateTime } from '@/shared/utils/format';

import { useReviewQueue } from '../api/exercisesApi';

/**
 * W-09 Review Queue (SRS 3.6.4): hàng chờ, bài mới nộp ở trên, tìm và lọc theo xe (Duy 21/12). Bấm Xem xét mở P-10 ở màn riêng cùng bố cục xem bài tập
 * (sơ đồ giai đoạn, xem trước, tham chiếu giáo trình) — Duy 27/11.
 */
export function ReviewsPage() {
  const [page, setPage] = useState(1);
  // Duy 21/12: bài mới nộp lên đầu, tìm theo tên / mã / người soạn, lọc theo xe
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const vehicles = useVehicles();
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(text.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [text]);
  const queue = useReviewQueue(page, { q, vehicleId });
  const filtered = Boolean(q || vehicleId);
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
        </div>
        <div className="flex flex-wrap items-center gap-2 px-1">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tìm theo tên, mã bài hoặc người soạn"
              aria-label="Tìm bài chờ duyệt"
              className="pl-10"
            />
          </div>
          {(vehicles.data?.length ?? 0) > 1 ? (
            <FilterPills
              label="Xe"
              options={[
                { value: '', label: 'Mọi xe' },
                ...(vehicles.data ?? []).map((v) => ({ value: v.id, label: v.code })),
              ]}
              value={vehicleId}
              onChange={(v) => {
                setVehicleId(v);
                setPage(1);
              }}
            />
          ) : null}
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
            {filtered ? 'Không có bài chờ duyệt nào khớp tìm kiếm.' : 'Không có bài nào đang chờ duyệt.'}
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
