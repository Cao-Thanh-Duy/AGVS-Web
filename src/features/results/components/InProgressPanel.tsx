import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDateTime } from '@/shared/utils/format';

import { useInProgress } from '../api/resultsApi';
import { MODE_LABELS, type InProgressSession } from '../types';
import { formatDuration } from '../utils/format';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

/** Học viên đang tập (BR-41). Phiên mất heartbeat quá 10 phút tự biến mất khỏi danh sách. */
export function InProgressPanel({ classId }: { classId?: string }) {
  const list = useInProgress(classId);
  const columns: DataTableColumn<InProgressSession>[] = [
    {
      key: 'trainee',
      header: 'Học viên',
      cell: (s) => (
        <div className="grid gap-0.5">
          <span className="font-medium">{s.traineeName ?? s.traineeUsername}</span>
          <span className="font-mono text-xs text-muted-foreground">{s.traineeUsername}</span>
        </div>
      ),
    },
    {
      key: 'exercise',
      header: 'Bài / kịch bản',
      cell: (s) => s.exerciseName ?? scenarioDisplayCode(s.scenarioCode) ?? '—',
    },
    { key: 'mode', header: 'Chế độ', cell: (s) => MODE_LABELS[s.mode], className: 'hidden md:table-cell' },
    { key: 'stage', header: 'Giai đoạn', cell: (s) => s.currentStage, className: 'w-24' },
    {
      // Duy 07/12 (contract.41): giây từ lúc bắt đầu theo heartbeat gần nhất (30 giây một lần), như chip "Đã làm" trong mô phỏng
      key: 'elapsed',
      header: 'Đã làm',
      cell: (s) =>
        s.elapsedSec == null ? '—' : <span className="font-mono">{formatDuration(s.elapsedSec)}</span>,
      className: 'w-24',
    },
    {
      key: 'hb',
      header: 'Tín hiệu cuối',
      cell: (s) => formatDateTime(s.lastHeartbeatAt),
      className: 'hidden sm:table-cell',
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'text-right',
      cell: (s) => (
        <Button asChild variant="ghost" size="sm">
          <Link to={`${ROUTES.results}/sessions/${s.sessionId}`}>Xem</Link>
        </Button>
      ),
    },
  ];
  return (
    <section className="mb-8 grid gap-3" aria-labelledby="inprogress-h">
      <h2 id="inprogress-h" className="text-lg font-semibold">
        Đang tập
      </h2>
      <DataTable
        columns={columns}
        rows={list.data}
        getRowId={(s) => s.sessionId}
        loading={list.isPending}
        error={list.isError ? describeApiError(list.error) : null}
        emptyMessage="Hiện không có học viên nào đang tập."
      />
    </section>
  );
}
