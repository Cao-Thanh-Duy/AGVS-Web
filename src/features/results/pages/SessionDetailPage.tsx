import { ArrowLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { NativeSelect } from '@/components/ui/native-select';
import { PageHeader } from '@/features/portal';
import { LEVEL_LABELS, TIME_LABELS } from '@/shared/constants/levels';
import { GROUP_LABELS, MISTAKE_LABELS, type MistakeGroup } from '@/features/simulation-settings';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { LessonPreview } from '@/shared/components/LessonPreview';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';

import { useApronMaps, useSessionDetail, useSessionTrack } from '../api/resultsApi';
import { AttemptStrip } from '../components/AttemptStrip';
import { CommentBox } from '../components/CommentBox';
import { TrackLegend, TrackMap } from '../components/TrackMap';
import { MODE_LABELS, OUTCOME_LABELS, SEVERITY_LABELS, type SessionViolation, type Severity } from '../types';
import { pickApronMap } from '../utils/apronMaps';
import { formatDuration, formatElapsed } from '../utils/format';
import { changedGroupWeights, scoreNote, stageRows, stageWeight, type StageRow } from '../utils/scoreNote';
import { stageSpans } from '../utils/stageSpans';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

interface TimelineRow extends SessionViolation {
  stageNumber: number;
}

/**
 * W-13 Session Detail (SRS 3.13.3): điểm từng giai đoạn, dòng thời gian lỗi, đường chạy trên bản đồ sân đỗ
 * kèm chú thích và hoạt cảnh xem trước bài (Duy 26/11), nhận xét. Bấm một lỗi ở dòng thời gian để đánh dấu trên bản đồ.
 */
export function SessionDetailPage() {
  const { id = '' } = useParams();
  const detail = useSessionDetail(id);
  const track = useSessionTrack(id);
  const maps = useApronMaps();
  const [severity, setSeverity] = useState<'' | Severity>('');
  const [picked, setPicked] = useState<TimelineRow | null>(null);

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
  const highlight = picked && shown.includes(picked) ? picked : null;
  // Mã kịch bản từng giai đoạn (bộ luyện tập chiếu lần lượt), phiên cũ chỉ có mã chung
  const previewCodes = [...new Set(d.stages.map((s) => s.scenarioCode).filter((c): c is string => !!c))];
  if (previewCodes.length === 0 && d.scenarioCode) previewCodes.push(d.scenarioCode);
  const hasTrack = (track.data?.length ?? 0) > 0;
  // bản đồ đúng cảnh của bài (tàu bay, dolly đặt sẵn); chưa tải xong danh mục thì vẽ nền trơn
  const map = maps.data ? pickApronMap(maps.data, previewCodes, track.data?.[0]) : null;
  // contract.43 / .44: giai đoạn chưa làm tính 0, lỗi Nguy hiểm thì cả bài 0 — ghi rõ cách ra điểm
  const score = scoreNote(d);
  const rows = stageRows(d);
  const totalSec = d.endedAt ? (Date.parse(d.endedAt) - Date.parse(d.startedAt)) / 1000 : null;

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
        title={d.exerciseName ?? scenarioDisplayCode(d.scenarioCode) ?? 'Chi tiết phiên'}
        // Duy 28/11: phiên bài giao ghi rõ của lớp nào, ai giao
        description={[
          d.traineeUsername,
          MODE_LABELS[d.mode],
          d.className ? `Lớp ${d.className}` : null,
          d.assignedBy ? `giao bởi ${d.assignedBy}` : null,
          formatDateTime(d.startedAt),
        ]
          .filter(Boolean)
          .join(' · ')}
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <Fact label="Kết quả" value={OUTCOME_LABELS[d.outcome] + (d.late ? ' (nộp trễ)' : '')} />
        <Fact
          label="Điểm"
          value={d.score === null ? '—' : String(d.score)}
          note={score.note}
          warn={score.warn}
        />
        {/* Duy 07/12 (contract.41): tổng thời gian = endedAt − startedAt, cùng số với chip "Đã làm" trong mô phỏng */}
        <Fact
          label="Thời gian làm"
          value={totalSec === null ? '—' : formatDuration(totalSec)}
          note={d.timeLimitMin ? `Tối đa ${d.timeLimitMin} phút` : undefined}
          warn={totalSec !== null && !!d.timeLimitMin && totalSec > d.timeLimitMin * 60}
        />
        {/* contract.66 (Hoàng 19/12): xếp loại theo điểm, thời gian so với ước tính xếp riêng */}
        <Fact label="Xếp loại" value={d.level ? LEVEL_LABELS[d.level] : 'Chưa xếp loại'} />
        <Fact
          label="So với thời gian ước tính"
          value={d.timeRating ? TIME_LABELS[d.timeRating] : '—'}
          note={d.timePct == null ? undefined : `${Math.round(d.timePct)}% thời gian ước tính`}
        />
        <Fact label="Thời tiết" value={d.weatherPresetName ?? '—'} />
        <Fact label="Phản ứng sự cố" value={d.reactionTimeSec == null ? '—' : `${d.reactionTimeSec} giây`} />
      </div>

      <AttemptStrip attempts={d.attempts ?? []} currentId={d.sessionId} />

      <section className="mb-8 grid gap-3" aria-labelledby="stages-h">
        <h2 id="stages-h" className="text-lg font-semibold">
          Điểm từng giai đoạn
        </h2>
        <DataTable
          columns={[
            { key: 'n', header: 'Giai đoạn', cell: (s) => s.stageNumber, className: 'w-28' },
            { key: 'sc', header: 'Kịch bản', cell: (s) => scenarioDisplayCode(s.scenarioCode) ?? '—' },
            // GĐ4 (contract.36): giai đoạn vào bằng chuyển cảnh = bản mô phỏng đặt lại xe vì không khớp giai đoạn trước, không trừ điểm
            ...(rows.length > 1
              ? [
                  {
                    key: 'entry',
                    header: 'Cách vào',
                    cell: (s: StageRow) =>
                      s.missing ? (
                        <span className="text-muted-foreground">—</span>
                      ) : s.entry === 'AUTO_TRANSITION' ? (
                        <Badge
                          variant="outline"
                          className="border-chart-2 text-foreground"
                          title="Giai đoạn này không bắt đầu ở chỗ giai đoạn trước kết thúc nên bản mô phỏng đã đặt lại xe. Không trừ điểm."
                        >
                          Chuyển cảnh
                        </Badge>
                      ) : s.entry === 'CONTINUED' ? (
                        <span className="text-muted-foreground">Nối tiếp</span>
                      ) : (
                        <span className="text-muted-foreground">
                          {s.stageNumber === 1 ? 'Bắt đầu bài' : '—'}
                        </span>
                      ),
                  },
                ]
              : []),
            {
              key: 'time',
              header: 'Thời gian',
              cell: (s) =>
                s.missing ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <StageTime durationSec={s.durationSec} estimatedMinutes={s.estimatedMinutes} />
                ),
              className: 'w-48',
            },
            // hội đồng 12/12 (contract.52): điểm bài = trung bình có trọng số các giai đoạn
            ...(rows.length > 1
              ? [
                  {
                    key: 'weight',
                    header: 'Trọng số',
                    cell: (s: StageRow) => `×${stageWeight(d, s.stageNumber)}`,
                    className: 'w-24 font-mono',
                  },
                ]
              : []),
            {
              key: 'score',
              header: 'Điểm',
              cell: (s) =>
                s.missing ? (
                  <span className="text-muted-foreground" title="Giai đoạn chưa làm tính 0 vào điểm bài">
                    0
                  </span>
                ) : (
                  s.score
                ),
              className: 'w-24',
            },
            {
              key: 'out',
              header: 'Kết quả',
              cell: (s) =>
                s.missing ? (
                  <Badge variant="outline">Chưa làm</Badge>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    <Badge variant={s.outcome === 'PASSED' ? 'default' : 'secondary'}>
                      {OUTCOME_LABELS[s.outcome]}
                    </Badge>
                    {(s.violations ?? []).some((v) => v.severity === 'CRITICAL') ? (
                      <Badge variant="destructive">Lỗi Nguy hiểm</Badge>
                    ) : null}
                  </div>
                ),
            },
          ]}
          rows={rows}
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
        {changedGroupWeights(d).length > 0 ? (
          <p className="text-sm text-muted-foreground">
            Điểm trừ đã nhân hệ số nhóm lỗi của bài:{' '}
            {changedGroupWeights(d)
              .map(([g, w]) => `${GROUP_LABELS[g as MistakeGroup] ?? g} ×${String(w).replace('.', ',')}`)
              .join(' · ')}
            .
          </p>
        ) : null}
        <DataTable
          columns={timelineColumns}
          rows={shown}
          getRowId={(v) => `${v.stageNumber}-${v.atSec}-${v.mistakeType}`}
          onRowClick={(v) => setPicked((p) => (p === v ? null : v))}
          emptyMessage={severity ? 'Không có lỗi nào ở mức độ này.' : 'Phiên này không có lỗi nào.'}
        />
      </section>

      <section className="mb-8 grid gap-3" aria-labelledby="track-h">
        <h2 id="track-h" className="text-lg font-semibold">
          Đường chạy
        </h2>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(260px,340px)]">
          <div className="grid gap-3">
            {track.isPending ? <StateBox>Đang tải đường chạy…</StateBox> : null}
            {track.isError ? <StateBox tone="error">{describeApiError(track.error)}</StateBox> : null}
            {track.data && hasTrack ? (
              <>
                <TrackMap
                  key={d.sessionId}
                  samples={track.data}
                  violations={shown}
                  highlight={highlight}
                  map={map}
                  stages={
                    d.stages.length > 1 ? stageSpans(d.stages, track.data[track.data.length - 1]?.t ?? 0) : []
                  }
                />
                <TrackLegend violations={shown} />
                <p className="text-xs text-muted-foreground">
                  Điểm vi phạm theo bộ lọc mức độ ở trên; bấm một lỗi trong dòng thời gian để đánh dấu nó trên
                  bản đồ. Bấm hoặc giữ một giai đoạn để tô phần đường của giai đoạn đó.
                </p>
              </>
            ) : null}
            {track.data && !hasTrack ? (
              <StateBox>Phiên này không có đường chạy — bài không ghi lại vị trí xe.</StateBox>
            ) : null}
          </div>
          <div className="grid gap-2 lg:sticky lg:top-4">
            <h3 className="text-sm font-semibold">Xem trước bài</h3>
            {previewCodes.length ? (
              <LessonPreview codes={previewCodes} />
            ) : (
              <StateBox>Không có hoạt cảnh xem trước cho phiên này.</StateBox>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-3" aria-labelledby="comment-h">
        <h2 id="comment-h" className="sr-only">
          Nhận xét
        </h2>
        {/* Duy 27/11: nhận xét chỉ cho kết quả bài giao, và chỉ người đã giao bài đó (Backend báo canComment) */}
        {d.canComment ? (
          <CommentBox
            key={d.sessionId + (d.instructorComment ?? '')}
            sessionId={d.sessionId}
            initial={d.instructorComment ?? ''}
            author={commentAuthor(d.commentedBy, d.commentedAt)}
          />
        ) : (
          <div className="grid gap-1.5 rounded-3xl border border-border bg-card px-5 py-4">
            <p className="text-sm font-medium">Nhận xét của giảng viên</p>
            {d.instructorComment ? (
              <>
                <p className="text-sm whitespace-pre-line">{d.instructorComment}</p>
                {commentAuthor(d.commentedBy, d.commentedAt) ? (
                  <p className="text-xs text-muted-foreground">
                    {commentAuthor(d.commentedBy, d.commentedAt)}
                  </p>
                ) : null}
              </>
            ) : null}
            <p className="text-xs text-muted-foreground">
              {d.mode === 'ASSIGNED'
                ? 'Chỉ giảng viên đã giao bài này cho lớp mới viết được nhận xét.'
                : 'Lượt tự luyện không có nhận xét — nhận xét chỉ dành cho kết quả bài giao.'}
            </p>
          </div>
        )}
      </section>
    </>
  );
}

/** "Nhận xét của Trần Thị Bình · 23:12 28/11/2026"; nhận xét viết trước 28/11 không có người viết → null. */
function commentAuthor(by?: string | null, at?: string | null): string | null {
  if (!by) return null;
  return `Nhận xét của ${by}${at ? ` · ${formatDateTime(at)}` : ''}`;
}

function Fact({ label, value, note, warn }: { label: string; value: string; note?: string; warn?: boolean }) {
  return (
    <div className="rounded-lg border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('mt-1 text-lg font-medium', warn && 'text-destructive')}>{value}</p>
      {note ? <p className="mt-0.5 text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}

/** Thời gian giai đoạn (contract.41) so với thời gian ước tính của kịch bản; phiên cũ không có số thì "—". */
function StageTime({
  durationSec,
  estimatedMinutes,
}: {
  durationSec?: number | null;
  estimatedMinutes?: number | null;
}) {
  if (durationSec == null) return <span className="text-muted-foreground">—</span>;
  const limit = estimatedMinutes ? estimatedMinutes * 60 : null;
  const over = limit !== null && durationSec > limit ? durationSec - limit : 0;
  return (
    <div className="grid gap-0.5">
      <span className={cn('font-mono', over > 0 && 'text-destructive')}>{formatDuration(durationSec)}</span>
      {limit !== null ? (
        <span className={cn('text-xs', over > 0 ? 'text-destructive' : 'text-muted-foreground')}>
          {over > 0
            ? `Quá ${formatDuration(over)} · ước tính ${estimatedMinutes} phút`
            : `Ước tính ${estimatedMinutes} phút`}
        </span>
      ) : null}
    </div>
  );
}
