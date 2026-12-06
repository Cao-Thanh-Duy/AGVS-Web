import { Eye, MessageSquareText, X } from 'lucide-react';
import { Link } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDateTime } from '@/shared/utils/format';

import { useAssignmentResults } from '../api/classesApi';
import { RESULT_STATUS_LABELS, SCORING_METHODS, type Assignment, type AssignmentResult } from '../types';

/**
 * W-11 tab Bài đã giao (Duy 28/11): bấm một bài giao thì xem kết quả từng học viên của lớp — trạng thái, điểm cao nhất, số lượt
 * (chỉ lượt từ lúc lớp giao bài), nhận xét mới nhất kèm người nhận xét. Nhận xét viết trước 28/11 không có tên người viết.
 */
export function AssignmentResults({
  classId,
  assignment,
  onClose,
}: {
  classId: string;
  assignment: Assignment;
  onClose: () => void;
}) {
  const results = useAssignmentResults(classId, assignment.exerciseId);
  const rows = results.data?.items;
  const sessionHref = (id: string) => `${ROUTES.results}/sessions/${id}`;
  const scoring = SCORING_METHODS[assignment.scoringMethod ?? 'BEST'];

  const columns: DataTableColumn<AssignmentResult>[] = [
    {
      key: 'trainee',
      header: 'Học viên',
      cell: (r) => (
        <div className="grid gap-0.5">
          <span className="font-medium">{r.traineeName}</span>
          <span className="font-mono text-xs text-muted-foreground">{r.traineeUsername}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Kết quả',
      cell: (r) => (
        <Badge variant={r.status === 'PASSED' ? 'default' : 'secondary'}>
          {RESULT_STATUS_LABELS[r.status]}
          {r.late ? ' · trễ' : ''}
        </Badge>
      ),
    },
    // điểm theo cách tính của bài giao (Backend tính sẵn: cao nhất / gần nhất / đầu tiên / trung bình)
    { key: 'best', header: scoring.label, cell: (r) => r.bestScore ?? '—', className: 'w-32' },
    {
      key: 'count',
      header: 'Số lượt',
      cell: (r) =>
        assignment.maxAttempts ? `${r.attemptCount} / ${assignment.maxAttempts}` : r.attemptCount,
      className: 'w-20',
    },
    {
      key: 'comment',
      header: 'Nhận xét',
      cell: (r) =>
        r.latestComment ? (
          <div className="grid max-w-md gap-1">
            <span className="flex items-start gap-1.5">
              <MessageSquareText className="mt-0.5 size-3.5 flex-none text-muted-foreground" aria-hidden />
              <span className="line-clamp-2">{r.latestComment}</span>
            </span>
            <span className="text-xs text-muted-foreground">
              {r.commentedBy ?? 'Giảng viên'}
              {r.commentedAt ? ` · ${formatDateTime(r.commentedAt)}` : ''}
            </span>
          </div>
        ) : (
          <span className="text-muted-foreground">Chưa có</span>
        ),
    },
    {
      key: 'open',
      header: <span className="sr-only">Xem</span>,
      className: 'text-right',
      cell: (r) => {
        const id = r.commentedSessionId ?? r.bestSessionId ?? r.lastSessionId;
        return id ? (
          <Button asChild variant="ghost" size="sm">
            <Link to={sessionHref(id)}>Xem</Link>
          </Button>
        ) : null;
      },
    },
  ];

  return (
    <section aria-labelledby="assign-results-h" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="grid gap-0.5">
          <h3 id="assign-results-h" className="text-base font-semibold">
            Kết quả · {assignment.exerciseName}
          </h3>
          <p className="text-sm text-muted-foreground">
            Giao bởi <span className="font-mono">{assignment.assignedBy}</span> ·{' '}
            {formatDateTime(assignment.createdAt)}
            {assignment.dueAt ? ` · hạn ${formatDateTime(assignment.dueAt)}` : ' · không hạn'}
            {` · ${assignment.maxAttempts ? `tối đa ${assignment.maxAttempts} lần` : 'không giới hạn lượt'} · tính theo ${scoring.label.toLowerCase()}`}
          </p>
        </div>
        <div className="flex gap-1">
          <Button asChild variant="outline" size="sm">
            <Link to={`${ROUTES.exercises}/${assignment.exerciseId}/edit`}>
              <Eye aria-hidden /> Xem bài tập
            </Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X aria-hidden /> Đóng
          </Button>
        </div>
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(r) => r.traineeId}
        loading={results.isPending}
        error={results.isError ? describeApiError(results.error) : null}
        emptyMessage="Lớp chưa có học viên."
      />
    </section>
  );
}
