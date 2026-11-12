import { Eye } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/features/portal';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDateTime } from '@/shared/utils/format';

import { useReviewQueue } from '../api/exercisesApi';
import { ReviewDialog } from '../components/ReviewDialog';
import type { ExerciseVersionSummary } from '../types';

/** W-09 Review Queue (SRS 3.6.4): bài PENDING, cũ nhất trước; mở P-10 để duyệt hoặc trả lại. */
export function ReviewsPage() {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ExerciseVersionSummary | null>(null);
  const queue = useReviewQueue(page);

  const columns: DataTableColumn<ExerciseVersionSummary>[] = [
    {
      key: 'name',
      header: 'Bài tập',
      cell: (v) => (
        <div className="grid gap-0.5">
          <span className="font-medium">{v.exerciseName ?? '—'}</span>
          <span className="text-xs text-muted-foreground">Phiên bản {v.versionNumber}</span>
        </div>
      ),
    },
    {
      key: 'author',
      header: 'Người gửi',
      cell: (v) => v.authorUsername ?? '—',
      className: 'hidden sm:table-cell',
    },
    {
      key: 'submitted',
      header: 'Ngày gửi',
      cell: (v) => (
        <span className="font-mono text-xs">{v.submittedAt ? formatDateTime(v.submittedAt) : '—'}</span>
      ),
      className: 'hidden md:table-cell',
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'text-right',
      cell: (v) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelected(v)}
          aria-label={`Xem xét ${v.exerciseName ?? 'bài tập'}`}
        >
          <Eye aria-hidden /> Xem xét
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        screen="W-09"
        title="Duyệt bài tập"
        description="Các bài giảng viên đã nộp, bài chờ lâu nhất ở trên cùng."
      />
      <DataTable
        columns={columns}
        rows={queue.data?.items}
        getRowId={(v) => v.id}
        loading={queue.isPending}
        error={queue.isError ? describeApiError(queue.error) : null}
        emptyMessage="Không có bài nào đang chờ duyệt."
        pagination={
          queue.data
            ? {
                page: queue.data.page,
                pageSize: queue.data.pageSize,
                total: queue.data.total,
                onPageChange: setPage,
              }
            : undefined
        }
      />
      <ReviewDialog item={selected} onClose={() => setSelected(null)} />
    </>
  );
}
