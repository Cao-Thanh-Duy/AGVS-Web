import { ArrowLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { NativeSelect } from '@/components/ui/native-select';
import { PageHeader } from '@/features/portal';
import { MISTAKE_LABELS } from '@/features/simulation-settings';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDateTime } from '@/shared/utils/format';

import { useSessionDetail, useSessionTrack } from '../api/resultsApi';
import { CommentBox } from '../components/CommentBox';
import { TrackMap } from '../components/TrackMap';
import { MODE_LABELS, OUTCOME_LABELS, SEVERITY_LABELS, type SessionViolation, type Severity } from '../types';
import { formatElapsed } from '../utils/format';

interface TimelineRow extends SessionViolation {
  stageNumber: number;
}

/** W-13 Session Detail (SRS 3.13.3): điểm từng giai đoạn, dòng thời gian lỗi, đường chạy, nhận xét. */
export function SessionDetailPage() {
  const { id = '' } = useParams();
  const detail = useSessionDetail(id);
  const track = useSessionTrack(id);
  const [severity, setSeverity] = useState<'' | Severity>('');

  const timeline = useMemo<TimelineRow[]>(
    () =>
      (detail.data?.stages ?? [])
        .flatMap((s) =>
          // type sinh ra giao hai kiểu mảng nên mất `penalty`; hợp đồng bảo đảm SessionViolation
          ((s.violations ?? []) as SessionViolation[]).map((v) => ({ ...v, stageNumber: s.stageNumber })),
        )
        .sort((a, b) => a.atSec - b.atSec),
    [detail.data],
  );

  if (detail.isPending) return <StateBox>Đang tải…</StateBox>;
  if (detail.isError) return <StateBox tone="error">{describeApiError(detail.error)}</StateBox>;
  const d = detail.data;
  const shown = severity ? timeline.filter((v) => v.severity === severity) : timeline;

  const timelineColumns: DataTableColumn<TimelineRow>[] = [
    {
      key: 'at',
      header: 'Thời điểm',
      cell: (v) => <span className="font-mono">{formatElapsed(v.atSec)}</span>,
      className: 'w-24',
    },
    { key: 'stage', header: 'Giai đoạn', cell: (v) => v.stageNumber, className: 'w-24' },
    { key: 'type', header: 'Lỗi', cell: (v) => MISTAKE_LABELS[v.mistakeType] },
    {
      key: 'severity',
      header: 'Mức độ',
      cell: (v) => (
        <Badge variant={v.severity === 'CRITICAL' ? 'destructive' : 'secondary'}>
          {SEVERITY_LABELS[v.severity]}
        </Badge>
      ),
    },
    { key: 'penalty', header: 'Điểm trừ', cell: (v) => `−${v.penalty}`, className: 'w-24' },
    {
      key: 'msg',
      header: 'Lời nhắc',
      cell: (v) => v.feedbackMessage ?? '—',
      className: 'hidden md:table-cell',
    },
  ];

  return (
    <>
      <Link
        to={ROUTES.results}
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Về kết quả học viên
      </Link>
      <PageHeader
        screen="W-13"
        title={d.exerciseName ?? d.scenarioCode ?? 'Chi tiết phiên'}
        description={`${d.traineeUsername ?? ''} · ${MODE_LABELS[d.mode]} · ${formatDateTime(d.startedAt)}`}
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Fact label="Kết quả" value={OUTCOME_LABELS[d.outcome] + (d.late ? ' (nộp trễ)' : '')} />
        <Fact label="Điểm" value={d.score === null ? '—' : String(d.score)} />
        <Fact label="Thời tiết" value={d.weatherPresetName ?? '—'} />
        <Fact label="Phản ứng sự cố" value={d.reactionTimeSec == null ? '—' : `${d.reactionTimeSec} giây`} />
      </div>

      <section className="mb-8 grid gap-3" aria-labelledby="stages-h">
        <h2 id="stages-h" className="text-lg font-semibold">
          Điểm từng giai đoạn
        </h2>
        <DataTable
          columns={[
            { key: 'n', header: 'Giai đoạn', cell: (s) => s.stageNumber, className: 'w-28' },
            { key: 'sc', header: 'Kịch bản', cell: (s) => s.scenarioCode ?? '—' },
            { key: 'score', header: 'Điểm', cell: (s) => s.score, className: 'w-24' },
            {
              key: 'out',
              header: 'Kết quả',
              cell: (s) => (
                <Badge variant={s.outcome === 'PASSED' ? 'default' : 'secondary'}>
                  {OUTCOME_LABELS[s.outcome]}
                </Badge>
              ),
            },
          ]}
          rows={d.stages}
          getRowId={(s) => String(s.stageNumber)}
          emptyMessage="Phiên chưa có giai đoạn nào."
        />
      </section>

      <section className="mb-8 grid gap-3" aria-labelledby="timeline-h">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="timeline-h" className="text-lg font-semibold">
            Dòng thời gian lỗi
          </h2>
          <div className="w-48">
            <NativeSelect
              aria-label="Lọc theo mức độ"
              value={severity}
              onChange={(e) => setSeverity(e.target.value as '' | Severity)}
            >
              <option value="">Mọi mức độ</option>
              {(Object.keys(SEVERITY_LABELS) as Severity[]).map((s) => (
                <option key={s} value={s}>
                  {SEVERITY_LABELS[s]}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>
        <DataTable
          columns={timelineColumns}
          rows={shown}
          getRowId={(v) => `${v.stageNumber}-${v.atSec}-${v.mistakeType}`}
          emptyMessage={severity ? 'Không có lỗi nào ở mức độ này.' : 'Phiên này không có lỗi nào.'}
        />
      </section>

      <section className="mb-8 grid gap-3" aria-labelledby="track-h">
        <h2 id="track-h" className="text-lg font-semibold">
          Đường chạy
        </h2>
        {track.isPending ? <StateBox>Đang tải đường chạy…</StateBox> : null}
        {track.isError ? <StateBox tone="error">{describeApiError(track.error)}</StateBox> : null}
        {track.data ? <TrackMap samples={track.data} violations={shown} /> : null}
        <p className="text-xs text-muted-foreground">
          Chấm xanh là điểm xuất phát, ô đen là điểm cuối; điểm vi phạm theo bộ lọc mức độ ở trên.
        </p>
      </section>

      <section className="grid gap-3" aria-labelledby="comment-h">
        <h2 id="comment-h" className="sr-only">
          Nhận xét
        </h2>
        <CommentBox
          key={d.sessionId + (d.instructorComment ?? '')}
          sessionId={d.sessionId}
          initial={d.instructorComment ?? ''}
        />
      </section>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-medium">{value}</p>
    </div>
  );
}
