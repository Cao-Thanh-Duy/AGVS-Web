import { Download } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { NativeSelect } from '@/components/ui/native-select';
import { useCurrentUser } from '@/features/auth';
import { useClasses, useMembers } from '@/features/classes';
import { EXERCISE_PURPOSE_LABELS, useAssignableExercises } from '@/features/exercises';
import { PageHeader } from '@/features/portal';
import { MISTAKE_LABELS } from '@/features/simulation-settings';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { FormField } from '@/shared/components/FormField';
import { LevelBadge, TimeBadge } from '@/shared/components/LevelBadge';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { saveBlob } from '@/shared/utils/files';
import { formatDateTime } from '@/shared/utils/format';

import { exportResults, useResults } from '../api/resultsApi';
import { InProgressPanel } from '../components/InProgressPanel';
import { SummaryTiles } from '../components/SummaryTiles';
import {
  ENROLLMENT_LABELS,
  SELF_KIND_LABELS,
  SELF_PRACTICE_LABEL,
  type EnrollmentStatus,
  type ResultFilters,
  type ResultSource,
  type TraineeResult,
} from '../types';
import { blobErrorCode } from '../utils/blobError';

const SORTS: Record<string, string> = {
  '-lastAttemptAt': 'Lần làm gần nhất',
  traineeName: 'Họ tên học viên',
  className: 'Lớp',
  exerciseName: 'Bài tập',
  '-bestScore': 'Điểm cao nhất',
  '-attemptCount': 'Số lần làm',
};

/** Ngày (yyyy-mm-dd) → đầu / cuối ngày theo giờ máy, đổi sang ISO UTC. */
const dayStart = (d: string) => new Date(`${d}T00:00:00`).toISOString();
const dayEnd = (d: string) => new Date(`${d}T23:59:59.999`).toISOString();

/** Giá trị của ô Lớp ngoài id lớp: lọc theo nguồn kết quả (bài giao qua lớp / tự luyện ngoài lớp). */
const SOURCE_OPTIONS: Record<ResultSource, string> = { CLASS: '__class', SELF: '__self' };
const sessionHref = (id: string) => `${ROUTES.results}/sessions/${id}`;
// Duy 27/11: mở lượt tính điểm (điểm cao nhất, BR-27), không phải lượt mới nhất; Backend cũ chưa có bestSessionId thì lượt mới nhất
const openId = (r: TraineeResult) => r.bestSessionId ?? r.lastSessionId ?? null;

/**
 * W-12 Trainee Results (SRS 3.13.2): mỗi dòng = học viên × bài giao của lớp, hoặc học viên × bài tự luyện ngoài lớp
 * (Duy 26/11 — mặc định hiện hết, chọn lớp mới thu hẹp). Bấm dòng mở phiên gần nhất (W-13).
 */
export function ResultsPage() {
  const navigate = useNavigate();
  // Duy 27/11: giảng viên chỉ thấy kết quả bài mình giao cho lớp mình; tự luyện ngoài lớp chỉ Training Manager xem
  const selfVisible = useCurrentUser().role === 'TRAINING_MANAGER';
  const [params, setParams] = useSearchParams();
  const [exporting, setExporting] = useState<'CSV' | 'PDF' | null>(null);
  const classId = params.get('classId') ?? undefined;
  const fromDay = params.get('from') ?? '';
  const toDay = params.get('to') ?? '';
  const sourceParam = params.get('source');
  const source: ResultSource | undefined =
    selfVisible && (sourceParam === 'CLASS' || sourceParam === 'SELF') ? sourceParam : undefined;
  const filters: ResultFilters = {
    classId,
    source: classId ? undefined : source,
    traineeId: params.get('traineeId') ?? undefined,
    exerciseId: params.get('exerciseId') ?? undefined,
    outcome: (params.get('outcome') as EnrollmentStatus | null) ?? undefined,
    from: fromDay ? dayStart(fromDay) : undefined,
    to: toDay ? dayEnd(toDay) : undefined,
  };
  const sort = params.get('sort') ?? '-lastAttemptAt';
  const page = Number(params.get('page') ?? 1) || 1;
  const invalidRange = Boolean(fromDay && toDay && toDay < fromDay);

  const classes = useClasses({ page: 1, pageSize: 100 });
  const members = useMembers(classId ?? '');
  const exercises = useAssignableExercises();
  const results = useResults({ ...(invalidRange ? {} : filters), page, pageSize: 20, sort });

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === 'classId') next.delete('traineeId'); // học viên thuộc lớp đã chọn
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }

  /** Ô Lớp: một lớp cụ thể, hoặc một nguồn (chỉ bài giao / chỉ tự luyện), hoặc tất cả. */
  function setClassOrSource(value: string) {
    const next = new URLSearchParams(params);
    next.delete('classId');
    next.delete('source');
    next.delete('traineeId');
    next.delete('page');
    const picked = (Object.keys(SOURCE_OPTIONS) as ResultSource[]).find((k) => SOURCE_OPTIONS[k] === value);
    if (picked) next.set('source', picked);
    else if (value) next.set('classId', value);
    setParams(next, { replace: true });
  }

  async function runExport(format: 'CSV' | 'PDF') {
    setExporting(format);
    try {
      const blob = await exportResults(format, filters);
      saveBlob(blob, `ket-qua-hoc-vien.${format === 'CSV' ? 'csv' : 'pdf'}`);
      toast.success('Đã xuất file.');
    } catch (err) {
      const code = await blobErrorCode(err);
      toast.error(
        code === 'EXPORT_TOO_LARGE'
          ? 'Quá nhiều dòng để xuất (tối đa 10.000). Thu hẹp bộ lọc rồi thử lại.'
          : describeApiError(err),
      );
    } finally {
      setExporting(null);
    }
  }

  const columns: DataTableColumn<TraineeResult>[] = [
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
      key: 'class',
      header: 'Lớp',
      cell: (r) => r.className ?? <span className="text-muted-foreground">{SELF_PRACTICE_LABEL}</span>,
      className: 'hidden md:table-cell',
    },
    {
      key: 'exercise',
      header: 'Bài tập',
      cell: (r) => (
        <div className="grid gap-0.5">
          <span>{r.exerciseName}</span>
          {SELF_KIND_LABELS[r.kind] ? (
            <span className="text-xs text-muted-foreground">{SELF_KIND_LABELS[r.kind]}</span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Kết quả',
      cell: (r) => (
        <div className="flex flex-wrap items-center gap-1">
          <Badge variant={r.status === 'PASSED' ? 'default' : 'secondary'}>
            {ENROLLMENT_LABELS[r.status]}
          </Badge>
          {r.late ? <Badge variant="outline">Nộp trễ</Badge> : null}
        </div>
      ),
    },
    { key: 'best', header: 'Điểm cao nhất', cell: (r) => r.bestScore ?? '—', className: 'w-28' },
    // hội đồng 12/12 (contract.56) + Hoàng 19/12 (contract.66): xếp loại theo điểm, thời gian xếp riêng
    {
      key: 'level',
      header: 'Xếp loại',
      cell: (r) => (r.status === 'NOT_STARTED' ? '—' : <LevelBadge level={r.level} />),
      className: 'hidden w-32 sm:table-cell',
    },
    {
      key: 'time',
      header: 'Thời gian',
      cell: (r) =>
        r.status === 'NOT_STARTED' ? '—' : <TimeBadge rating={r.timeRating} timePct={r.timePct} />,
      className: 'hidden w-32 md:table-cell',
    },
    { key: 'count', header: 'Số lần', cell: (r) => r.attemptCount, className: 'hidden w-20 sm:table-cell' },
    {
      key: 'last',
      header: 'Lần làm gần nhất',
      cell: (r) => (r.lastAttemptAt ? formatDateTime(r.lastAttemptAt) : '—'),
      className: 'hidden lg:table-cell',
    },
    {
      key: 'mistakes',
      header: 'Lỗi hay gặp',
      cell: (r) =>
        r.frequentMistakes?.length ? r.frequentMistakes.map((m) => MISTAKE_LABELS[m]).join(', ') : '—',
      className: 'hidden xl:table-cell',
    },
    {
      key: 'open',
      header: <span className="sr-only">Xem phiên</span>,
      cell: (r) =>
        openId(r) ? (
          <Link
            to={sessionHref(openId(r)!)}
            className="text-sm font-medium underline-offset-4 hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            Xem
          </Link>
        ) : null,
      className: 'w-16 text-right',
    },
  ];

  return (
    <>
      <PageHeader
        title="Kết quả học viên"
        description="Kết quả bài giao qua lớp và các lượt tự luyện của học viên. Bấm một dòng để xem lần làm gần nhất."
        actions={
          <>
            <Button disabled={exporting !== null || invalidRange} onClick={() => void runExport('CSV')}>
              <Download aria-hidden /> Xuất CSV
            </Button>
            <Button
              variant="outline"
              disabled={exporting !== null || invalidRange}
              onClick={() => void runExport('PDF')}
            >
              <Download aria-hidden /> Xuất PDF
            </Button>
          </>
        }
      />
      <form
        className="mb-6 grid gap-3 rounded-3xl border border-border bg-card p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4"
        onSubmit={(e) => e.preventDefault()}
      >
        <FormField id="rs-class" label="Lớp">
          <NativeSelect
            value={classId ?? (source ? SOURCE_OPTIONS[source] : '')}
            onChange={(e) => setClassOrSource(e.target.value)}
          >
            <option value="">{selfVisible ? 'Tất cả (lớp và tự luyện)' : 'Tất cả lớp của tôi'}</option>
            {selfVisible ? (
              <>
                <option value={SOURCE_OPTIONS.CLASS}>Chỉ bài giao qua lớp</option>
                <option value={SOURCE_OPTIONS.SELF}>{SELF_PRACTICE_LABEL}</option>
              </>
            ) : null}
            {classes.data?.items.length ? (
              <optgroup label="Theo lớp">
                {classes.data.items.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </NativeSelect>
        </FormField>
        <FormField
          id="rs-trainee"
          label="Học viên"
          hint={classId ? undefined : 'Chọn lớp để lọc theo học viên.'}
        >
          <NativeSelect
            value={filters.traineeId ?? ''}
            disabled={!classId}
            onChange={(e) => setParam('traineeId', e.target.value)}
          >
            <option value="">Tất cả học viên</option>
            {members.data?.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.fullName}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="rs-exercise" label="Bài tập">
          <NativeSelect
            value={filters.exerciseId ?? ''}
            onChange={(e) => setParam('exerciseId', e.target.value)}
          >
            <option value="">Tất cả bài</option>
            {/* Gom theo loại bài: bài tự soạn hay được giao nhất nên đứng đầu, 19 bài học xuống cuối */}
            {(['CUSTOM', 'PRACTICE', 'LEARN'] as const).map((purpose) => {
              const group = exercises.exercises.filter((x) => x.purpose === purpose);
              return group.length > 0 ? (
                <optgroup key={purpose} label={EXERCISE_PURPOSE_LABELS[purpose]}>
                  {group.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </optgroup>
              ) : null;
            })}
          </NativeSelect>
        </FormField>
        <FormField id="rs-outcome" label="Kết quả">
          <NativeSelect value={filters.outcome ?? ''} onChange={(e) => setParam('outcome', e.target.value)}>
            <option value="">Tất cả</option>
            {(Object.keys(ENROLLMENT_LABELS) as EnrollmentStatus[]).map((s) => (
              <option key={s} value={s}>
                {ENROLLMENT_LABELS[s]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="rs-from" label="Từ ngày">
          <DateInput value={fromDay} onValueChange={(v) => setParam('from', v)} />
        </FormField>
        <FormField
          id="rs-to"
          label="Đến ngày"
          error={invalidRange ? 'Ngày kết thúc phải sau ngày bắt đầu.' : undefined}
        >
          <DateInput value={toDay} onValueChange={(v) => setParam('to', v)} />
        </FormField>
        <FormField id="rs-sort" label="Sắp xếp">
          <NativeSelect value={sort} onChange={(e) => setParam('sort', e.target.value)}>
            {Object.entries(SORTS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </form>
      <InProgressPanel classId={classId} />
      <SummaryTiles filters={invalidRange ? { classId } : filters} />
      <DataTable
        columns={columns}
        rows={results.data?.items}
        getRowId={(r) => `${r.traineeId}-${r.assignmentId ?? `${r.kind}-${r.exerciseId}`}`}
        onRowClick={(r) => {
          const sid = openId(r);
          if (sid) void navigate(sessionHref(sid));
        }}
        loading={results.isPending}
        error={results.isError ? describeApiError(results.error) : null}
        emptyMessage={
          source === 'SELF' ? 'Chưa có lượt tự luyện nào khớp bộ lọc.' : 'Không có kết quả nào khớp bộ lọc.'
        }
        pagination={
          results.data
            ? {
                page: results.data.page,
                pageSize: results.data.pageSize,
                total: results.data.total,
                onPageChange: (p) => setParam('page', String(p)),
              }
            : undefined
        }
      />
    </>
  );
}
