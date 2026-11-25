import {
  BookOpen,
  Flag,
  Gauge,
  ListChecks,
  Lock,
  Minus,
  Play,
  Plus,
  Scale,
  Scan,
  TriangleAlert,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { MISTAKE_LABELS, SEVERITY_LABELS, severityOf, useScoreRules } from '@/features/simulation-settings';
import { LessonPreview } from '@/shared/components/LessonPreview';
import { useCanvasView } from '@/shared/hooks/useCanvasView';
import { cn } from '@/shared/utils/cn';

import { useFaultCatalogue } from '../api/scenariosApi';
import { GROUP_LABELS, ZONE_LABELS, type Scenario, type ScenarioFaultOption } from '../types';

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

function triggerText(f: ScenarioFaultOption) {
  const t = f.defaultTrigger;
  if (t.kind === 'STEP_REACHED') return `Khi tới bước ${t.stepOrder ?? '?'}`;
  if (t.kind === 'ROUTE_POSITION') return `Tại ${t.routePositionCode ?? '—'}`;
  return `Sau ${t.seconds ?? 0} giây từ đầu giai đoạn`;
}

/**
 * Sơ đồ kịch bản (W-05 chi tiết) — chỉ xem: kịch bản do đội phát triển dựng sẵn cùng bản client, Portal không sửa (BR-09, Duy 25/11).
 * Cùng kiểu sơ đồ giai đoạn của W-08 (tiêu đề tròn, trục dọc rẽ nhánh, thẻ bo tròn, nền chấm, kéo / phóng) nhưng bày hết nội dung
 * ra thẻ thay vì viên tóm tắt + bảng chỉnh. Thẻ xếp theo luồng (không toạ độ tay), cỡ khung đo bằng ResizeObserver để Vừa khung.
 */
export function ScenarioCanvas({ scenario: s }: { scenario: Scenario }) {
  const faults = useFaultCatalogue();
  const scoring = useScoreRules();
  const contentRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { viewportRef, view, panning, zoomIn, zoomOut, reset, fit, fitReadable, handlers } =
    useCanvasView(size);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    // offsetWidth / Height không tính transform scale: đúng cỡ khung vẽ trước khi phóng
    const measure = () => setSize({ width: el.offsetWidth, height: el.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // vừa khung (vẫn đọc được chữ) khi đo xong lần đầu
  const fitted = useRef(false);
  useEffect(() => {
    if (fitted.current || size.width === 0) return;
    fitted.current = true;
    fitReadable();
  }, [size.width, fitReadable]);

  const objectives = useMemo(() => {
    const steps = [...s.steps].sort((a, b) => a.order - b.order);
    const objs = [...s.objectives].sort((a, b) => a.order - b.order);
    if (objs.length === 0) return [{ key: 0, title: null, meta: '', steps }];
    return objs.map((o) => ({
      key: o.order,
      title: `Mục tiêu ${o.order} · ${OBJECTIVE_NAMES[o.type] ?? o.type}`,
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

  const faultName = (code: string) => faults.data?.find((f) => f.code === code)?.name ?? code;
  const faultAtStep = (order: number) =>
    s.faultOptions.filter(
      (f) => f.defaultTrigger.kind === 'STEP_REACHED' && f.defaultTrigger.stepOrder === order,
    );

  return (
    <div className="relative h-[calc(100dvh-14rem)] min-h-[30rem] overflow-clip rounded-3xl border border-border bg-sidebar">
      <div
        ref={viewportRef}
        {...handlers}
        role="region"
        aria-label={`Sơ đồ kịch bản ${s.code} (chỉ xem). Kéo để di chuyển, Ctrl và lăn chuột để phóng to hoặc thu nhỏ.`}
        className={cn('absolute inset-0 touch-none select-none', panning ? 'cursor-grabbing' : 'cursor-grab')}
        style={{
          backgroundImage: 'radial-gradient(var(--color-tree) 1px, transparent 1px)',
          backgroundSize: `${22 * view.z}px ${22 * view.z}px`,
          backgroundPosition: `${view.x}px ${view.y}px`,
        }}
      >
        <div
          ref={contentRef}
          className="absolute top-0 left-0 flex w-max origin-top-left items-start gap-16 p-2"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}
        >
          {/* cột trái: tiêu đề + nhánh nội dung (như cột viên của sơ đồ giai đoạn) */}
          <div className="grid w-[26rem] gap-0">
            <div className="flex items-center gap-3">
              <span className="grid size-10 flex-none place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_0_6px_var(--color-sidebar)]">
                <Flag className="size-4" aria-hidden />
              </span>
              <span className="text-xl font-medium whitespace-nowrap">Kịch bản</span>
              <span className="truncate rounded-full bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
                {s.code}
              </span>
            </div>
            <Tree>
              <Branch>
                <Card icon={ListChecks} title="Các bước" aside={`${s.steps.length} bước`}>
                  <div className="grid gap-4">
                    {objectives.map((o) => (
                      <div key={o.key} className="grid gap-2">
                        {o.title ? (
                          <p className="text-xs font-semibold">
                            {o.title}
                            {o.meta ? (
                              <span className="ml-1.5 font-mono font-normal text-muted-foreground">
                                {o.meta}
                              </span>
                            ) : null}
                          </p>
                        ) : null}
                        <ol className="grid gap-2">
                          {o.steps.map((st) => (
                            <li key={st.order} className="grid gap-1.5 rounded-2xl bg-secondary/60 px-3 py-2">
                              <span className="flex gap-2.5">
                                <span className="grid size-6 flex-none place-items-center rounded-full bg-card text-[11px] font-semibold tabular-nums">
                                  {st.order}
                                </span>
                                <span className="min-w-0 flex-1 text-[13px] leading-snug">
                                  {st.instruction}
                                  {st.mandatory ? null : (
                                    <span className="ml-1.5 rounded-full bg-card px-2 py-0.5 text-[10px] text-muted-foreground">
                                      tuỳ chọn
                                    </span>
                                  )}
                                </span>
                              </span>
                              {st.manualReference ? (
                                <span className="pl-8 font-mono text-[10px] text-muted-foreground">
                                  {st.manualReference}
                                </span>
                              ) : null}
                              {faultAtStep(st.order).map((f) => (
                                <span
                                  key={f.faultCode}
                                  className="ml-8 inline-flex items-center gap-1.5 justify-self-start rounded-full bg-chart-2 px-2.5 py-1 text-[11px] font-medium text-white"
                                >
                                  <TriangleAlert className="size-3" aria-hidden /> Có thể gài:{' '}
                                  {faultName(f.faultCode)}
                                </span>
                              ))}
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                </Card>
              </Branch>
              <Branch>
                <Card
                  icon={TriangleAlert}
                  title="Sự cố có thể gài"
                  aside={s.faultOptions.length > 0 ? `${s.faultOptions.length} sự cố` : undefined}
                >
                  {s.faultOptions.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Kịch bản không có sự cố.</p>
                  ) : (
                    <ul className="grid gap-2">
                      {s.faultOptions.map((f) => (
                        <li key={f.faultCode} className="grid gap-0.5 rounded-2xl bg-chart-2/12 px-3 py-2">
                          <span className="text-[13px] font-medium">{faultName(f.faultCode)}</span>
                          <span className="text-xs text-muted-foreground">
                            {triggerText(f)}
                            {f.maxReactionSec ? ` · phản ứng trong ${f.maxReactionSec} giây` : ''}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">{f.faultCode}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </Branch>
              <Branch>
                <Card icon={Gauge} title="Tốc độ và hoàn thành">
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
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
                      value={
                        s.completionTolerances?.positionM != null
                          ? `±${s.completionTolerances.positionM} m`
                          : '—'
                      }
                    />
                    <Item
                      label="Dung sai hướng"
                      value={
                        s.completionTolerances?.headingDeg != null
                          ? `±${s.completionTolerances.headingDeg}°`
                          : '—'
                      }
                    />
                  </dl>
                </Card>
              </Branch>
              <Branch last>
                <Card icon={Scale} title="Chấm điểm" aside={`${s.ruleOptions.length} loại lỗi`}>
                  <ul className="grid divide-y divide-border">
                    {s.ruleOptions.map((o) => {
                      // điểm riêng của kịch bản (W-06), không có thì mặc định; mức độ suy từ điểm (contract.21)
                      const def = scoring.data?.rules.find((r) => r.mistakeType === o.ruleKey);
                      const penalty = o.penalty ?? def?.defaultPenalty;
                      const sev =
                        o.severity === 'CRITICAL' || def?.critical
                          ? 'CRITICAL'
                          : severityOf(penalty ?? 0, false);
                      return (
                        <li key={o.ruleKey} className="flex items-center gap-2 py-1.5 text-xs">
                          <span className="min-w-0 flex-1">{MISTAKE_LABELS[o.ruleKey] ?? o.ruleKey}</span>
                          <span className="w-20 text-muted-foreground">{REQUIREMENT[o.requirement]}</span>
                          <span className={cn('w-20 text-right', sev === 'CRITICAL' && 'text-destructive')}>
                            {SEVERITY_LABELS[sev]}
                          </span>
                          <span className="w-9 text-right font-mono">
                            {penalty != null ? `−${penalty}` : '—'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              </Branch>
            </Tree>
          </div>

          {/* cột phải: thông tin + xem trước + thực thể tham gia (như cụm thẻ kịch bản của sơ đồ giai đoạn) */}
          <div className="grid w-[24rem] gap-0 pt-5">
            <Tree>
              <Branch>
                <Card icon={BookOpen} title="Thông tin">
                  <p className="text-[15px] leading-snug font-semibold">{s.name}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{s.description}</p>
                  <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    <Item label="Xe" value={s.vehicleCode} mono />
                    <Item label="Nhóm bài" value={GROUP_LABELS[s.exerciseGroup]} />
                    <Item label="Tuyến" value={(s.routeCodes ?? []).join(', ') || '—'} mono />
                    <Item label="Điểm xuất phát" value={(s.startPointCodes ?? []).join(', ') || '—'} mono />
                    <Item label="Bản đồ" value={s.mapCode} mono />
                    <Item
                      label="Giáo trình"
                      value={[s.syllabusCode, s.manualSection && `§${s.manualSection}`, s.manualPages]
                        .filter(Boolean)
                        .join(' · ')}
                      mono
                    />
                  </dl>
                </Card>
              </Branch>
              <Branch>
                {/* data-canvas-node: bấm nút tạm dừng / chọn trong khung mà không bắt đầu kéo sơ đồ */}
                <div data-canvas-node className="cursor-default">
                  <Card icon={Play} title="Xem trước">
                    <LessonPreview codes={[s.code]} />
                  </Card>
                </div>
              </Branch>
              <Branch last>
                <Card icon={Users} title="Thực thể tham gia">
                  <ParticipantsView traffic={s.apronTraffic ?? null} />
                </Card>
              </Branch>
            </Tree>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex flex-wrap items-end justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-card/90 px-3 py-1.5 text-xs text-muted-foreground shadow-sm max-sm:hidden">
          <Lock className="size-3" aria-hidden /> Chỉ xem — kịch bản do đội phát triển dựng sẵn · Kéo để di
          chuyển · Ctrl + lăn chuột để phóng to / thu nhỏ
        </p>
        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-card p-1 shadow-sm">
          <ToolButton label="Thu nhỏ" onClick={zoomOut}>
            <Minus className="size-4" aria-hidden />
          </ToolButton>
          <button
            type="button"
            onClick={reset}
            title="Về 100 %"
            className="h-8 min-w-14 cursor-pointer rounded-full px-2 text-xs font-medium tabular-nums hover:bg-secondary"
          >
            {Math.round(view.z * 100)} %
          </button>
          <ToolButton label="Phóng to" onClick={zoomIn}>
            <Plus className="size-4" aria-hidden />
          </ToolButton>
          <ToolButton label="Vừa khung" onClick={fit}>
            <Scan className="size-4" aria-hidden />
          </ToolButton>
        </div>
      </div>
    </div>
  );
}

/** Trục dọc rẽ nhánh như sơ đồ giai đoạn: mỗi nhánh một nét ngang nối vào thẻ, nhánh cuối bo góc. */
function Tree({ children }: { children: ReactNode }) {
  return <ul className="grid gap-4 pt-4 pl-[19px]">{children}</ul>;
}

function Branch({ last = false, children }: { last?: boolean; children: ReactNode }) {
  return (
    <li className="relative pl-9">
      <span
        aria-hidden
        className={cn(
          'absolute -top-4 left-0 w-0 border-l-2 border-tree',
          last ? 'h-[calc(1rem+28px)]' : '-bottom-4',
        )}
      />
      <span aria-hidden className="absolute top-[26px] left-0 w-9 border-t-2 border-tree" />
      {children}
    </li>
  );
}

function Card({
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
    <section className="grid gap-2 rounded-[1.75rem] bg-card p-4 shadow-sm">
      <header className="flex items-center gap-2">
        <span className="grid size-9 flex-none place-items-center rounded-full bg-secondary">
          <Icon className="size-4" aria-hidden />
        </span>
        <h2 className="flex-1 text-[15px] font-medium">{title}</h2>
        {aside ? <span className="text-xs text-muted-foreground">{aside}</span> : null}
      </header>
      {children}
    </section>
  );
}

function Item({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="grid min-w-0 gap-0.5">
      <dt className="text-[10px] text-muted-foreground">{label}</dt>
      <dd className={cn('break-words', mono && 'font-mono text-[11px]')}>{value || '—'}</dd>
    </div>
  );
}

function ToolButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-8 cursor-pointer place-items-center rounded-full outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </button>
  );
}
