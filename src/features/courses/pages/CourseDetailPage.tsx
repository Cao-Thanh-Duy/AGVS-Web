import { ArrowLeft, Download, Flag, Pencil, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth';
import { PageHeader, Stat } from '@/features/portal';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { LevelCountsLine } from '@/shared/components/LevelBadge';
import { CLASS_STATUS_LABELS } from '@/features/classes';

import { useCourse, useCourseAction, useCourseReport, useCourseReportFile } from '../api/coursesApi';
import { CourseDialog } from '../components/CourseDialog';
import { COURSE_STATUS_LABELS, courseSpan, type CourseReportClass } from '../types';

/** "12/30 · 40 %" — số ô trên tổng ô và tỉ lệ; không có ô thì "—". */
function ratio(n: number, total: number): string {
  return total === 0 ? '—' : `${n}/${total} · ${Math.round((n / total) * 100)} %`;
}

/**
 * Chi tiết khoá học + báo cáo tổng kết (nhận xét hội đồng 12/12: báo cáo cấp khoá học, lớp học).
 * Ô = một học viên × một bài giao của lớp, điểm theo cách lấy điểm của bài giao (như tab Tiến độ của lớp).
 */
export function CourseDetailPage() {
  const { id = '' } = useParams();
  const user = useCurrentUser();
  const isManager = user.role === 'TRAINING_MANAGER';
  const course = useCourse(id);
  const report = useCourseReport(id);
  const action = useCourseAction();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);

  if (course.isPending) return <StateBox>Đang tải…</StateBox>;
  if (course.isError || !course.data)
    return <StateBox tone="error">{describeApiError(course.error)}</StateBox>;
  const c = course.data;
  const ended = c.status === 'ENDED';
  const r = report.data;
  const span = courseSpan(c);

  const columns: DataTableColumn<CourseReportClass>[] = [
    {
      key: 'class',
      header: 'Lớp',
      className: 'min-w-48',
      cell: (k) => (
        <div className="grid gap-0.5">
          <Link to={`${ROUTES.classes}/${k.classId}`} className="font-medium hover:underline">
            {k.name}
          </Link>
          <span className="text-xs text-muted-foreground">
            {k.instructorName}
            {k.status === 'ACTIVE' ? '' : ` · ${CLASS_STATUS_LABELS[k.status]}`}
          </span>
        </div>
      ),
    },
    { key: 'trainees', header: 'Học viên', className: 'w-24 font-mono', cell: (k) => k.traineeCount },
    { key: 'assignments', header: 'Bài giao', className: 'w-24 font-mono', cell: (k) => k.assignmentCount },
    {
      key: 'attempted',
      header: 'Đã làm',
      className: 'w-32 font-mono whitespace-nowrap',
      cell: (k) => ratio(k.attemptedCount, k.cellCount),
    },
    {
      key: 'passed',
      header: 'Đạt',
      className: 'w-32 font-mono whitespace-nowrap',
      cell: (k) => ratio(k.passedCount, k.cellCount),
    },
    { key: 'avg', header: 'Điểm TB', className: 'w-20 font-mono', cell: (k) => k.averageScore ?? '—' },
    {
      key: 'all',
      header: 'Đạt hết bài',
      className: 'w-28 font-mono',
      cell: (k) => `${k.traineesAllPassed}/${k.traineeCount}`,
    },
    {
      key: 'levels',
      header: 'Xếp loại',
      className: 'min-w-56',
      cell: (k) => <LevelCountsLine counts={k.levels} />,
    },
  ];

  return (
    <>
      <Link
        to={ROUTES.courses}
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Về danh sách khoá học
      </Link>
      <PageHeader
        title={c.name}
        description={c.description ?? undefined}
        actions={
          isManager ? (
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Pencil aria-hidden /> Sửa
              </Button>
              <Button variant="outline" onClick={() => setConfirm(true)}>
                {ended ? <RotateCcw aria-hidden /> : <Flag aria-hidden />}
                {ended ? 'Mở lại khoá' : 'Kết thúc khoá'}
              </Button>
            </>
          ) : undefined
        }
      />
      <div className="mb-6 flex flex-wrap gap-2">
        <Badge className="font-mono">{c.code}</Badge>
        <Badge variant={ended ? 'secondary' : 'default'}>{COURSE_STATUS_LABELS[c.status]}</Badge>
        {span ? <Badge variant="secondary">{span}</Badge> : null}
        {isManager ? null : <Badge variant="secondary">Chỉ các lớp của bạn trong khoá</Badge>}
      </div>

      <section aria-labelledby="course-report-h" className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="course-report-h" className="text-base font-semibold">
            Báo cáo tổng kết khoá
          </h2>
          <ReportExport courseId={c.id} disabled={!report.data} />
        </div>
        {report.isError ? (
          <StateBox tone="error">{describeApiError(report.error)}</StateBox>
        ) : (
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              ink
              label="Lớp"
              value={r?.classCount}
              sub={r ? `${r.assignmentCount} bài giao` : undefined}
              mono
            />
            <Stat
              label="Học viên"
              value={r?.traineeCount}
              sub={r ? `${r.traineesAllPassed} người đạt hết bài được giao` : undefined}
              mono
            />
            <Stat
              label="Tỉ lệ đạt"
              value={
                r
                  ? r.cellCount === 0
                    ? '—'
                    : `${Math.round((r.passedCount / r.cellCount) * 100)} %`
                  : undefined
              }
              sub={
                r ? `làm ${r.attemptedCount} · đạt ${r.passedCount} trên ${r.cellCount} lượt giao` : undefined
              }
              mono
            />
            <Stat
              label="Điểm trung bình"
              value={r?.averageScore ?? (r ? '—' : undefined)}
              sub="theo trọng số bài giao"
              mono
            />
          </dl>
        )}
        {r ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-3xl border border-border bg-card px-4 py-3">
            <span className="text-sm font-medium">Xếp loại học viên</span>
            <LevelCountsLine counts={r.levels} />
          </div>
        ) : null}
        <DataTable
          columns={columns}
          rows={r?.classes}
          getRowId={(k) => k.classId}
          loading={report.isPending}
          error={null}
          emptyMessage="Khoá học chưa có lớp nào."
          caption="Tổng kết từng lớp trong khoá"
        />
        {r ? (
          <p className="text-xs text-muted-foreground">
            Mỗi lượt giao là một học viên với một bài giao của lớp. Đã làm, đạt tính theo cách lấy điểm của
            bài giao; điểm trung bình theo trọng số bài giao. Xếp loại học viên theo điểm trung bình (bài quá
            hạn chưa làm tính 0); thời gian xếp riêng. Bấm tên lớp để xem tiến độ từng học viên.
          </p>
        ) : null}
      </section>

      <CourseDialog open={editing} value={c} onOpenChange={setEditing} />
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={ended ? 'Mở lại khoá học?' : 'Kết thúc khoá học?'}
        description={
          ended
            ? 'Khoá mở lại thì giảng viên tạo được lớp mới trong khoá.'
            : 'Khoá đã kết thúc không nhận lớp mới. Các lớp và bài giao đang có giữ nguyên.'
        }
        confirmLabel={ended ? 'Mở lại' : 'Kết thúc'}
        onConfirm={async () => {
          try {
            await action.mutateAsync({ id: c.id, action: ended ? 'reopen' : 'end' });
            toast.success(ended ? 'Đã mở lại khoá học.' : 'Đã kết thúc khoá học.');
            setConfirm(false);
          } catch (err) {
            toast.error(describeApiError(err));
            throw err;
          }
        }}
      />
    </>
  );
}

/** Xuất bản tổng kết khoá: PDF (từng lớp, xếp loại, học viên từng lớp) hoặc CSV (mỗi dòng một học viên × một lớp). */
function ReportExport({ courseId, disabled }: { courseId: string; disabled: boolean }) {
  const file = useCourseReportFile();
  const [busy, setBusy] = useState<'PDF' | 'CSV' | null>(null);

  async function run(format: 'PDF' | 'CSV') {
    setBusy(format);
    try {
      await file.mutateAsync({ id: courseId, format });
      toast.success('Đã xuất file.');
    } catch (err) {
      toast.error(describeApiError(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" disabled={disabled || busy !== null} onClick={() => void run('PDF')}>
        <Download aria-hidden /> {busy === 'PDF' ? 'Đang xuất…' : 'Xuất PDF'}
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={disabled || busy !== null}
        onClick={() => void run('CSV')}
      >
        <Download aria-hidden /> {busy === 'CSV' ? 'Đang xuất…' : 'Xuất CSV'}
      </Button>
    </div>
  );
}
