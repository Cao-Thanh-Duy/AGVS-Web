import { Badge } from '@/components/ui/badge';
import { useScenarioDetails } from '@/features/scenarios';
import { MISTAKE_LABELS, type MistakeType } from '@/features/simulation-settings';

import {
  CONDITION_LABELS,
  FAULT_LABELS,
  SEVERITY_LABELS,
  STATUS_LABELS,
  TIME_OF_DAY_LABELS,
  type ExerciseVersion,
} from '../types';
import type { Change } from '../utils/versionDiff';

interface VersionViewProps {
  version: ExerciseVersion;
  changes?: Change[] | null;
}

/** Bài tập chỉ đọc cho người duyệt (P-10): thông tin, giai đoạn, quy tắc chấm, điều kiện hoàn thành. */
export function VersionView({ version, changes }: VersionViewProps) {
  const ids = [...new Set(version.stages.map((s) => s.scenarioId))];
  const scenarios = useScenarioDetails(ids);
  const byId = new Map(ids.map((id, i) => [id, scenarios[i]?.data]));
  return (
    <div className="grid min-w-0 gap-5 text-sm">
      <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
        <dt className="text-muted-foreground">Tên bài</dt>
        <dd className="font-medium">
          {version.name} <Badge variant="secondary">{STATUS_LABELS[version.status]}</Badge>
        </dd>
        <dt className="text-muted-foreground">Tác giả · phiên bản</dt>
        <dd>
          {version.authorUsername ?? '—'} · v{version.versionNumber}
        </dd>
        <dt className="text-muted-foreground">Mục tiêu</dt>
        <dd>{version.learningObjective}</dd>
        <dt className="text-muted-foreground">Mục giáo trình</dt>
        <dd>{version.referenceProcedure || 'Theo kịch bản các giai đoạn'}</dd>
        <dt className="text-muted-foreground">Môi trường</dt>
        <dd>
          {TIME_OF_DAY_LABELS[version.timeOfDay]} · tối đa {version.timeLimitMin} phút ·{' '}
          {version.speedLimitKmh} km/h · đạt từ {version.passThreshold} điểm
        </dd>
      </dl>

      <section aria-label="Thay đổi so với bản trước" className="rounded-md bg-muted/40 p-3">
        <h3 className="mb-2 font-medium">Thay đổi so với bản trước</h3>
        {changes === undefined ? (
          <p className="text-muted-foreground">Đang so sánh…</p>
        ) : changes === null ? (
          <p className="text-muted-foreground">Đây là phiên bản đầu tiên của bài.</p>
        ) : changes.length === 0 ? (
          <p className="text-muted-foreground">Không có thay đổi về nội dung.</p>
        ) : (
          <ul className="grid gap-1">
            {changes.map((c) => (
              <li key={c.label}>
                <span className="font-medium">{c.label}:</span>{' '}
                <span className="text-muted-foreground line-through">{c.before}</span> →{' '}
                <span>{c.after}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ol className="grid gap-4">
        {version.stages.map((s) => {
          const sc = byId.get(s.scenarioId);
          return (
            <li key={s.stageNumber} className="min-w-0 rounded-md border border-border p-3">
              <p className="font-medium">
                Giai đoạn {s.stageNumber}: {sc ? `${sc.code} · ${sc.name}` : '…'}
              </p>
              <p className="mb-2 text-muted-foreground">
                Tuyến {s.routeCode}
                {sc?.manualSection ? ` · giáo trình mục ${sc.manualSection}` : ''}
                {s.fault ? ` · sự cố ${FAULT_LABELS[s.fault.faultCode]}` : ''}
              </p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[32rem] text-left">
                  <caption className="sr-only">Quy tắc chấm điểm giai đoạn {s.stageNumber}</caption>
                  <thead className="text-xs text-muted-foreground">
                    <tr>
                      <th className="py-1 pr-3 font-normal">Lỗi</th>
                      <th className="py-1 pr-3 font-normal">Mức độ</th>
                      <th className="py-1 pr-3 font-normal">Điểm trừ</th>
                      <th className="py-1 font-normal">Nguồn</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.rules.map((r, i) => (
                      <tr key={i} className="border-t border-border">
                        <td className="py-1 pr-3">
                          {r.mistakeType
                            ? (MISTAKE_LABELS[r.mistakeType as MistakeType] ?? r.mistakeType)
                            : r.triggerEvent}
                        </td>
                        <td className="py-1 pr-3">{SEVERITY_LABELS[r.severity]}</td>
                        <td className="py-1 pr-3 font-mono">{r.penalty}</td>
                        <td className="py-1">{r.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-muted-foreground">
                Điều kiện hoàn thành:{' '}
                {s.completionConditions.map((c) => CONDITION_LABELS[c.type]).join(', ') || '—'}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
