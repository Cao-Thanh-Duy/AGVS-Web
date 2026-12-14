import { Download } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Stat } from '@/features/portal';

import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { LevelBadge, LevelCountsLine } from '@/shared/components/LevelBadge';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';

import { useClassProgress, useClassReport } from '../api/classesApi';
import { RESULT_STATUS_LABELS, type ProgressCell, type ProgressTrainee } from '../types';

const sessionHref = (id: string) => `${ROUTES.results}/sessions/${id}`;

/** Ô điểm của một học viên với một bài giao: điểm theo cách tính của bài giao, màu theo kết quả, bấm mở lượt tính điểm (W-13). */
function ScoreCell({ cell }: { cell: ProgressCell }) {
  if (cell.status === 'NOT_STARTED') {
    return (
      <span className="text-muted-foreground" title="Chưa làm">
        —<span className="sr-only">Chưa làm</span>
      </span>
    );
  }
  const passed = cell.status === 'PASSED' || cell.status === 'COMPLETED';
  const label = `${RESULT_STATUS_LABELS[cell.status]} · ${cell.attemptCount} lượt${cell.late ? ' · trễ' : ''}`;
  const content = (
    <span className="inline-flex items-baseline gap-1">
      <span className={cn('font-mono font-semibold', passed ? 'text-success' : 'text-destructive')}>
        {cell.score ?? '—'}
      </span>
      {cell.level && cell.level !== 'NEEDS_PRACTICE' ? (
        <LevelBadge level={cell.level} timePct={cell.timePct} className="px-1.5 text-[10px]" />
      ) : null}
      <span className="text-xs text-muted-foreground">
        ×{cell.attemptCount}
        {cell.late ? ' · trễ' : ''}
      </span>
      <span className="sr-only">{RESULT_STATUS_LABELS[cell.status]}</span>
    </span>
  );
  const id = cell.bestSessionId ?? cell.lastSessionId;
  return id ? (
    <Link
      to={sessionHref(id)}
      title={label}
      className="rounded-md px-1 py-0.5 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
    >
      {content}
    </Link>
  ) : (
    <span title={label}>{content}</span>
  );
}

/**
 * W-11 tab Tiến độ (nhận xét hội đồng 12/12: giảng viên chưa thấy học viên đã làm những bài nào, tổng bao nhiêu):
 * mỗi học viên một dòng — đã làm / đạt trên số bài giao, điểm trung bình, số bài tự học / tự luyện ngoài lớp; mỗi bài giao một cột.
 */
export function ProgressPanel({ classId }: { classId: string }) {
  const progress = useClassProgress(classId);
  const report = useClassReport();
  const [exporting, setExporting] = useState<'PDF' | 'CSV' | null>(null);
  const data = progress.data;
  const exercises = data?.exercises ?? [];

  const columns: DataTableColumn<ProgressTrainee>[] = [
    {
      key: 'trainee',
      header: 'Học viên',
      className: 'min-w-44',
      cell: (t) => (
        <div className="grid gap-0.5">
          <span className="font-medium">{t.fullName}</span>
          <span className="font-mono text-xs text-muted-foreground">{t.username}</span>
        </div>
      ),
    },
    {
      key: 'done',
      header: 'Đã làm · đạt',
      className: 'w-32 whitespace-nowrap',
      cell: (t) => (
        <div className="grid gap-0.5">
          <span className="font-mono">
            {t.attemptedCount}/{t.assignedCount} · {t.passedCount}
          </span>
          <span className="text-xs text-muted-foreground">
            {t.lastAttemptAt ? formatDateTime(t.lastAttemptAt) : 'Chưa làm bài nào'}
          </span>
        </div>
      ),
    },
    {
      key: 'avg',
      header: 'Điểm TB',
      className: 'w-20 font-mono',
      cell: (t) => t.averageScore ?? '—',
    },
    {
      key: 'level',
      header: 'Xếp loại',
      className: 'w-32 whitespace-nowrap',
      cell: (t) => (
        <div className="grid justify-items-start gap-0.5">
          <LevelBadge level={t.level} timePct={t.timePct} />
          {t.timePct != null ? (
            <span className="text-xs text-muted-foreground">{Math.round(t.timePct)}% thời gian</span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'self',
      header: 'Tự luyện',
      className: 'w-28 whitespace-nowrap',
      cell: (t) => (
        <span className="text-sm" title="Số bài học quy trình / luyện tập đã tự làm ngoài lớp">
          {t.selfLearnCount} học · {t.selfPracticeCount} luyện
        </span>
      ),
    },
    ...exercises.map((e, i) => ({
      key: e.assignmentId,
      header: (
        <span className="grid w-36 gap-0.5 py-1 font-normal whitespace-normal" title={e.exerciseName}>
          <span className="line-clamp-2 font-medium text-foreground">{e.exerciseName}</span>
          <span className="text-xs text-muted-foreground">
            v{e.versionNumber}
            {e.weight > 1 ? ` · ×${e.weight}` : ''} · làm {e.attemptedCount} · đạt {e.passedCount}
          </span>
        </span>
      ),
      className: 'whitespace-nowrap',
      cell: (t: ProgressTrainee) => {
        const cell = t.cells[i];
        return cell ? <ScoreCell cell={cell} /> : null;
      },
    })),
  ];

  const trainees = data?.trainees ?? [];
  const started = trainees.filter((t) => t.attemptedCount > 0).length;
  const s = data?.summary;

  async function runExport(format: 'PDF' | 'CSV') {
    setExporting(format);
    try {
      await report.mutateAsync({ id: classId, format });
      toast.success('Đã xuất file.');
    } catch (err) {
      toast.error(describeApiError(err));
    } finally {
      setExporting(null);
    }
  }

  return (
    <section aria-labelledby="progress-h" className="grid gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-0.5">
          <h3 id="progress-h" className="text-base font-semibold">
            Tổng kết lớp
          </h3>
          <p className="text-sm text-muted-foreground">
            {data
              ? `${trainees.length} học viên · ${exercises.length} bài giao · ${started} người đã làm ít nhất một bài`
              : 'Mỗi ô là điểm theo cách tính của bài giao, ×N là số lượt; bấm ô để xem lượt tính điểm.'}
          </p>
        </div>
        {/* hội đồng 12/12: báo cáo tổng kết lớp (contract.56) */}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={exporting !== null || !data} onClick={() => void runExport('PDF')}>
            <Download aria-hidden /> Xuất PDF
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={exporting !== null || !data}
            onClick={() => void runExport('CSV')}
          >
            <Download aria-hidden /> Xuất CSV
          </Button>
        </div>
      </div>
      {s ? (
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            ink
            label="Làm hết bài giao"
            value={`${s.finishedTrainees}/${s.traineeCount}`}
            sub={`${s.assignmentCount} bài giao`}
            mono
          />
          <Stat label="Đạt hết bài giao" value={`${s.passedTrainees}/${s.traineeCount}`} mono />
          <Stat label="Điểm trung bình" value={s.averageScore ?? '—'} sub="theo trọng số bài giao" mono />
          <div className="grid content-start gap-1.5 rounded-3xl border border-border bg-card p-5">
            <dt className="text-[0.8125rem] text-muted-foreground">Xếp loại</dt>
            <dd>
              <LevelCountsLine counts={s.levels} />
            </dd>
          </div>
        </dl>
      ) : null}
      <DataTable
        columns={columns}
        rows={data?.trainees}
        getRowId={(t) => t.traineeId}
        loading={progress.isPending}
        error={progress.isError ? describeApiError(progress.error) : null}
        emptyMessage="Lớp chưa có học viên."
        caption="Tiến độ học viên theo từng bài giao"
      />
      {data ? (
        <p className="text-xs text-muted-foreground">
          Điểm xanh là đạt, đỏ là chưa đạt, — là chưa làm; ×N là số lượt. Bấm điểm để mở lượt tính điểm. Tự
          luyện là số bài học quy trình / luyện tập học viên tự làm ngoài lớp. Xếp loại từng bài theo điểm và
          thời gian làm so với thời gian ước tính; xếp loại học viên là trung bình theo trọng số các bài đã
          làm (bài lỡ hạn tính Cần luyện thêm).
        </p>
      ) : null}
    </section>
  );
}
