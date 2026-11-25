import { Gauge, ListChecks, Scale, TriangleAlert, Users, type LucideIcon } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';

import { MISTAKE_LABELS, SEVERITY_LABELS, severityOf, useScoreRules } from '@/features/simulation-settings';
import { cn } from '@/shared/utils/cn';

import { useFaultCatalogue } from '../api/scenariosApi';
import { ZONE_LABELS, type Scenario, type ScenarioFaultOption } from '../types';

import { ParticipantsView } from './ParticipantsView';

/** Tên loại mục tiêu lưu trong CSDL (theo bài học Unity); mã lạ hiện nguyên. */
const OBJECTIVE_NAMES: Record<string, string> = {
  INSPECT: 'Kiểm tra xe',
  START_UP: 'Khởi động',
  DRIVE: 'Lái xe',
  COUPLE: 'Nối rơ-moóc',
  TOW: 'Kéo',
  CONNECT_TOWBAR: 'Nối cần kéo',
  PUSHBACK: 'Đẩy lùi',
  PARK: 'Đỗ xe',
  SHUTDOWN: 'Tắt máy',
  REACH_ZONE: 'Tới vùng',
  STOP_AT_LINE: 'Dừng tại vạch',
  PARK_IN_BOX: 'Đỗ vào ô',
  HITCH_TOWBAR: 'Nối cần kéo',
  HITCH_DOLLY: 'Nối dolly',
  FOLLOW_PATH: 'Đi theo tuyến',
  COMPLETE_STEPS: 'Hoàn thành các bước',
};

const REQUIREMENT: Record<Scenario['ruleOptions'][number]['requirement'], string> = {
  REQUIRED: 'Bắt buộc',
  OPTIONAL: 'Tuỳ chọn',
  CONDITIONAL: 'Theo điều kiện',
};

const CONDITION: Record<NonNullable<Scenario['ruleOptions'][number]['condition']>, string> = {
  NIGHT_OR_WEATHER: 'Khi đêm, mưa, sương',
  FAULT: 'Khi có sự cố',
};

function triggerText(f: ScenarioFaultOption) {
  const t = f.defaultTrigger;
  if (t.kind === 'STEP_REACHED') return `Khi tới bước ${t.stepOrder ?? '?'}`;
  if (t.kind === 'ROUTE_POSITION') return `Tại ${t.routePositionCode ?? '—'}`;
  return `Sau ${t.seconds ?? 0} giây từ đầu giai đoạn`;
}

/** Mục tiêu kèm các bước của nó; kịch bản không ghi mục tiêu thì một nhóm không tên. */
function useObjectives(s: Scenario) {
  return useMemo(() => {
    const steps = [...s.steps].sort((a, b) => a.order - b.order);
    const objs = [...s.objectives].sort((a, b) => a.order - b.order);
    if (objs.length === 0) return [{ key: 0, title: null as string | null, meta: '', steps }];
    return objs.map((o) => ({
      key: o.order,
      title: `Mục tiêu ${o.order} · ${OBJECTIVE_NAMES[o.type] ?? o.type}` as string | null,
      meta: [
        o.targetCode,
        o.toleranceM != null ? `±${o.toleranceM} m` : null,
        o.maxSpeedKmh != null ? `≤ ${o.maxSpeedKmh} km/h` : null,
      ]
        .filter(Boolean)
        .join(' · '),
      steps: steps.filter((st) => st.objectiveOrder === o.order),
    }));
  }, [s.steps, s.objectives]);
}

function useFaultName() {
  const faults = useFaultCatalogue();
  return (code: string) => faults.data?.find((f) => f.code === code)?.name ?? code;
}

/** Tab Các bước: bước theo mục tiêu (mục giáo trình, sự cố gài ở bước) + sự cố có thể gài. */
export function ScenarioStepsSection({ scenario: s }: { scenario: Scenario }) {
  const objectives = useObjectives(s);
  const faultName = useFaultName();
  const faultAtStep = (order: number) =>
    s.faultOptions.filter(
      (f) => f.defaultTrigger.kind === 'STEP_REACHED' && f.defaultTrigger.stepOrder === order,
    );
  return (
    <div className="grid gap-5">
      <Card icon={ListChecks} title="Các bước" aside={`${s.steps.length} bước`}>
        <div className="grid gap-5">
          {objectives.map((o) => (
            <div key={o.key} className="grid gap-2">
              {o.title ? (
                <p className="text-sm font-semibold">
                  {o.title}
                  {o.meta ? (
                    <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">{o.meta}</span>
                  ) : null}
                </p>
              ) : null}
              <ol className="grid gap-2">
                {o.steps.map((st) => (
                  <li key={st.order} className="grid gap-1.5 rounded-2xl bg-secondary/60 px-3.5 py-2.5">
                    <span className="flex gap-3">
                      <span className="grid size-7 flex-none place-items-center rounded-full bg-card text-xs font-semibold tabular-nums">
                        {st.order}
                      </span>
                      <span className="min-w-0 flex-1 pt-0.5 text-sm leading-snug">
                        {st.instruction}
                        {st.mandatory ? null : (
                          <span className="ml-1.5 rounded-full bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
                            tuỳ chọn
                          </span>
                        )}
                      </span>
                    </span>
                    {st.manualReference ? (
                      <span className="pl-10 font-mono text-[11px] text-muted-foreground">
                        {st.manualReference}
                      </span>
                    ) : null}
                    {faultAtStep(st.order).map((f) => (
                      <span
                        key={f.faultCode}
                        className="ml-10 inline-flex items-center gap-1.5 justify-self-start rounded-full bg-chart-2 px-2.5 py-1 text-xs font-medium text-white"
                      >
                        <TriangleAlert className="size-3" aria-hidden /> Có thể gài: {faultName(f.faultCode)}
                      </span>
                    ))}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </Card>
      <Card
        icon={TriangleAlert}
        title="Sự cố có thể gài"
        aside={s.faultOptions.length > 0 ? `${s.faultOptions.length} sự cố` : undefined}
      >
        {s.faultOptions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Kịch bản không có sự cố.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {s.faultOptions.map((f) => (
              <li key={f.faultCode} className="grid gap-0.5 rounded-2xl bg-chart-2/12 px-3.5 py-2.5">
                <span className="text-sm font-medium">{faultName(f.faultCode)}</span>
                <span className="text-xs text-muted-foreground">
                  {triggerText(f)}
                  {f.maxReactionSec ? ` · phản ứng trong ${f.maxReactionSec} giây` : ''}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">{f.faultCode}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

/** Tab Thông tin: vùng tốc độ + dung sai hoàn thành. */
export function ScenarioSpeedCard({ scenario: s }: { scenario: Scenario }) {
  return (
    <Card icon={Gauge} title="Tốc độ và hoàn thành">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
        {(s.speedZones ?? []).length > 0 ? (
          (s.speedZones ?? []).map((z) => (
            <Item
              key={z.zoneCode}
              label={ZONE_LABELS[z.zoneCode] ?? z.zoneCode}
              value={`${z.limitKmh} km/h`}
            />
          ))
        ) : (
          <Item label="Vùng tốc độ" value="Theo giới hạn hệ thống" />
        )}
        <Item
          label="Dung sai vị trí"
          value={s.completionTolerances?.positionM != null ? `±${s.completionTolerances.positionM} m` : '—'}
        />
        <Item
          label="Dung sai hướng"
          value={s.completionTolerances?.headingDeg != null ? `±${s.completionTolerances.headingDeg}°` : '—'}
        />
      </dl>
    </Card>
  );
}

export function ScenarioParticipantsCard({ scenario: s }: { scenario: Scenario }) {
  return (
    <Card icon={Users} title="Thực thể tham gia">
      <ParticipantsView traffic={s.apronTraffic ?? null} />
    </Card>
  );
}

/** Tab Chấm điểm: loại lỗi kịch bản cho phép, bắt buộc / tuỳ chọn, mức độ, điểm trừ (riêng của kịch bản hoặc mặc định). */
export function ScenarioScoringSection({ scenario: s }: { scenario: Scenario }) {
  const scoring = useScoreRules();
  return (
    <Card icon={Scale} title="Quy tắc chấm điểm" aside={`${s.ruleOptions.length} loại lỗi`}>
      <p className="text-xs text-muted-foreground">
        Điểm trừ riêng của kịch bản chỉnh ở Cấu hình mô phỏng, tab Điểm trừ theo kịch bản. Mức độ tự theo điểm
        trừ.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="py-2 pr-3 font-medium">Loại lỗi</th>
              <th className="py-2 pr-3 font-medium">Áp dụng</th>
              <th className="py-2 pr-3 font-medium">Mức độ</th>
              <th className="py-2 text-right font-medium">Điểm trừ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {s.ruleOptions.map((o) => {
              const def = scoring.data?.rules.find((r) => r.mistakeType === o.ruleKey);
              const penalty = o.penalty ?? def?.defaultPenalty;
              const sev =
                o.severity === 'CRITICAL' || def?.critical ? 'CRITICAL' : severityOf(penalty ?? 0, false);
              return (
                <tr key={o.ruleKey}>
                  <td className="py-2.5 pr-3">{MISTAKE_LABELS[o.ruleKey] ?? o.ruleKey}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground">
                    {o.requirement === 'CONDITIONAL' && o.condition
                      ? CONDITION[o.condition]
                      : REQUIREMENT[o.requirement]}
                  </td>
                  <td className={cn('py-2.5 pr-3', sev === 'CRITICAL' && 'text-destructive')}>
                    {SEVERITY_LABELS[sev]}
                  </td>
                  <td className="py-2.5 text-right font-mono">
                    {penalty != null ? `−${penalty}` : '—'}
                    {o.penalty != null && def && o.penalty !== def.defaultPenalty ? (
                      <span className="ml-1.5 font-sans text-[11px] text-muted-foreground">riêng</span>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function Card({
  icon: Icon,
  title,
  aside,
  children,
}: {
  icon: LucideIcon;
  title: string;
  aside?: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-3 rounded-3xl bg-card p-5 shadow-sm">
      <header className="flex items-center gap-2">
        <span className="grid size-9 flex-none place-items-center rounded-full bg-secondary">
          <Icon className="size-4" aria-hidden />
        </span>
        <h2 className="flex-1 text-base font-medium">{title}</h2>
        {aside ? <span className="text-xs text-muted-foreground">{aside}</span> : null}
      </header>
      {children}
    </section>
  );
}

export function Item({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="grid min-w-0 gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn('break-words', mono && 'font-mono text-xs')}>{value || '—'}</dd>
    </div>
  );
}
