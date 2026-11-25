import { Flag, Gauge, Lock, Minus, Plus, Scale, Scan, TriangleAlert } from 'lucide-react';
import { useEffect, useMemo, type CSSProperties, type ReactNode } from 'react';

import { MISTAKE_LABELS, SEVERITY_LABELS, severityOf, useScoreRules } from '@/features/simulation-settings';
import { useCanvasView } from '@/shared/hooks/useCanvasView';
import { cn } from '@/shared/utils/cn';

import { useFaultCatalogue } from '../api/scenariosApi';
import { GROUP_LABELS, ZONE_LABELS, type Scenario, type ScenarioFaultOption } from '../types';
import { edges, layoutScenario, objectiveGroups, type Rect } from '../utils/scenarioLayout';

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

const place = (r: Rect): CSSProperties => ({ left: r.x, top: r.y, width: r.w, height: r.h });

function triggerText(f: ScenarioFaultOption) {
  const t = f.defaultTrigger;
  if (t.kind === 'STEP_REACHED') return `Khi tới bước ${t.stepOrder ?? '?'}`;
  if (t.kind === 'ROUTE_POSITION') return `Tại ${t.routePositionCode ?? '—'}`;
  return `Sau ${t.seconds ?? 0} giây`;
}

/**
 * Sơ đồ kịch bản dạng node (chỉ xem — kịch bản do đội phát triển dựng sẵn, BR-09): thông tin, quy tắc chấm, mục tiêu nối nhau,
 * mỗi mục tiêu kéo xuống chuỗi bước, sự cố gắn cạnh bước nó xảy ra, điều kiện hoàn thành. Kéo / phóng như sơ đồ giai đoạn W-08.
 */
export function ScenarioCanvas({ scenario: s }: { scenario: Scenario }) {
  const faultsCatalogue = useFaultCatalogue();
  const scoring = useScoreRules();
  const layout = useMemo(() => layoutScenario(s), [s]);
  const lines = useMemo(() => edges(layout), [layout]);
  const groups = useMemo(() => objectiveGroups(s), [s]);
  const size = { width: layout.width, height: layout.height };
  const { viewportRef, view, panning, zoomIn, zoomOut, reset, fit, fitReadable, handlers } =
    useCanvasView(size);

  // mở lần đầu: vừa khung nhưng chữ vẫn đọc được
  useEffect(() => {
    fitReadable();
  }, [fitReadable, s.id]);

  const faultName = (code: string) => faultsCatalogue.data?.find((f) => f.code === code)?.name ?? code;
  const stepFault = (order: number) =>
    s.faultOptions.find(
      (f) => f.defaultTrigger.kind === 'STEP_REACHED' && f.defaultTrigger.stepOrder === order,
    );
  const otherFaults = s.faultOptions.filter((f) => f.defaultTrigger.kind !== 'STEP_REACHED');
  const stepByOrder = new Map(s.steps.map((st) => [st.order, st]));

  return (
    <div className="relative h-[calc(100dvh-16rem)] min-h-[28rem] overflow-clip rounded-3xl border border-border bg-sidebar">
      <div
        ref={viewportRef}
        {...handlers}
        role="img"
        aria-label={`Sơ đồ kịch bản ${s.code}: ${s.steps.length} bước, ${s.faultOptions.length} sự cố có thể gài. Danh sách đầy đủ ở dưới.`}
        className={cn('absolute inset-0 touch-none select-none', panning ? 'cursor-grabbing' : 'cursor-grab')}
        style={{
          backgroundImage: 'radial-gradient(var(--color-tree) 1px, transparent 1px)',
          backgroundSize: `${22 * view.z}px ${22 * view.z}px`,
          backgroundPosition: `${view.x}px ${view.y}px`,
        }}
      >
        <div
          aria-hidden
          className="absolute top-0 left-0 origin-top-left"
          style={{
            width: size.width,
            height: size.height,
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`,
          }}
        >
          <svg
            className="pointer-events-none absolute top-0 left-0 overflow-visible text-tree"
            width={size.width}
            height={size.height}
          >
            <defs>
              <marker
                id="scenario-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="8"
                markerHeight="8"
                orient="auto"
              >
                <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
              </marker>
            </defs>
            <g fill="none" stroke="currentColor" strokeWidth={2}>
              {lines.arrows.map((d) => (
                <path key={d} d={d} markerEnd="url(#scenario-arrow)" />
              ))}
              {lines.solid.map((d) => (
                <path key={d} d={d} />
              ))}
              {lines.dashed.map((d) => (
                <path key={d} d={d} strokeDasharray="5 5" className="text-chart-2" stroke="currentColor" />
              ))}
            </g>
          </svg>

          {/* thông tin kịch bản */}
          <Card rect={layout.info} className="gap-3">
            <span className="font-mono text-[11px] text-muted-foreground">{s.code}</span>
            <span className="line-clamp-2 text-[15px] leading-snug font-semibold">{s.name}</span>
            <span className="line-clamp-3 text-xs text-muted-foreground">{s.description}</span>
            <dl className="mt-auto grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              <Item label="Xe" value={s.vehicleCode} mono />
              <Item label="Nhóm" value={GROUP_LABELS[s.exerciseGroup]} />
              <Item label="Tuyến" value={(s.routeCodes ?? []).join(', ') || '—'} mono />
              <Item label="Xuất phát" value={(s.startPointCodes ?? []).join(', ') || '—'} mono />
              <Item
                label="Giáo trình"
                value={[s.syllabusCode, s.manualSection && `§${s.manualSection}`].filter(Boolean).join(' ')}
                mono
              />
              <Item label="Bản đồ" value={s.mapCode} mono />
            </dl>
          </Card>

          {/* quy tắc chấm theo kịch bản */}
          <Card rect={layout.rules}>
            <CardTitle icon={Scale} title="Chấm điểm" aside={`${s.ruleOptions.length} loại lỗi`} />
            <ul className="grid">
              {s.ruleOptions.map((o) => {
                // điểm riêng của kịch bản (W-06), không có thì mặc định; mức độ suy từ điểm (contract.21)
                const def = scoring.data?.rules.find((r) => r.mistakeType === o.ruleKey);
                const penalty = o.penalty ?? def?.defaultPenalty;
                const sev =
                  o.severity === 'CRITICAL' || def?.critical ? 'CRITICAL' : severityOf(penalty ?? 0, false);
                return (
                  <li
                    key={o.ruleKey}
                    className="flex h-[30px] items-center gap-2 text-xs"
                    title={`${REQUIREMENT[o.requirement]} · ${SEVERITY_LABELS[sev]}`}
                  >
                    <span className="min-w-0 flex-1 truncate">{MISTAKE_LABELS[o.ruleKey] ?? o.ruleKey}</span>
                    <span className="text-[11px] text-muted-foreground">{REQUIREMENT[o.requirement]}</span>
                    <span
                      className={cn('w-10 text-right font-mono', sev === 'CRITICAL' && 'text-destructive')}
                    >
                      {penalty != null ? `−${penalty}` : '—'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>

          {layout.faults ? (
            <Card rect={layout.faults}>
              <CardTitle icon={TriangleAlert} title="Sự cố theo thời gian / vị trí" />
              <ul className="grid gap-2">
                {otherFaults.map((f) => (
                  <li
                    key={f.faultCode}
                    className="grid h-11 content-center rounded-2xl bg-chart-2/12 px-3 text-xs"
                  >
                    <span className="truncate font-medium">{faultName(f.faultCode)}</span>
                    <span className="text-muted-foreground">
                      {triggerText(f)}
                      {f.maxReactionSec ? ` · phản ứng ≤ ${f.maxReactionSec} giây` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {/* mục tiêu + bước */}
          {layout.objectives.map((o, k) => {
            const g = groups[k];
            const obj = g?.objective;
            return (
              <div key={o.order}>
                <div className="absolute flex items-center gap-3 rounded-full pr-4" style={place(o.head)}>
                  <span className="grid size-12 flex-none place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[0_0_0_6px_var(--color-sidebar)]">
                    {o.order}
                  </span>
                  <span className="grid min-w-0">
                    <span className="truncate text-lg font-medium">
                      {obj ? (OBJECTIVE_NAMES[obj.type] ?? obj.type) : 'Các bước'}
                    </span>
                    <span className="truncate font-mono text-[11px] text-muted-foreground">
                      {[
                        obj?.targetCode,
                        obj?.toleranceM != null ? `±${obj.toleranceM} m` : null,
                        obj?.maxSpeedKmh != null ? `≤ ${obj.maxSpeedKmh} km/h` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || `${o.steps.length} bước`}
                    </span>
                  </span>
                </div>
                {o.steps.map((box) => {
                  const st = stepByOrder.get(box.order);
                  const f = stepFault(box.order);
                  if (!st) return null;
                  return (
                    <div key={box.order}>
                      <Card rect={box.rect} className="gap-1 px-4 py-3">
                        <span className="flex items-center gap-2">
                          <span className="grid size-6 flex-none place-items-center rounded-full bg-secondary text-[11px] font-semibold tabular-nums">
                            {st.order}
                          </span>
                          <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-muted-foreground">
                            {st.manualReference ?? st.checkKey}
                          </span>
                          {st.mandatory ? null : (
                            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                              tuỳ chọn
                            </span>
                          )}
                        </span>
                        <span className="line-clamp-2 text-[13px] leading-snug">{st.instruction}</span>
                      </Card>
                      {box.fault && f ? (
                        <div
                          className="absolute flex items-center gap-2 rounded-full bg-chart-2 py-1 pr-3 pl-1 text-xs font-medium text-white"
                          style={place(box.fault)}
                        >
                          <span className="grid size-10 flex-none place-items-center rounded-full bg-white/20">
                            <TriangleAlert className="size-4" />
                          </span>
                          <span className="grid min-w-0">
                            <span className="truncate">{faultName(f.faultCode)}</span>
                            <span className="truncate text-[10px] opacity-80">
                              {f.maxReactionSec ? `Phản ứng ≤ ${f.maxReactionSec} giây` : triggerText(f)}
                            </span>
                          </span>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            );
          })}

          {/* hoàn thành */}
          <Card rect={layout.done}>
            <CardTitle icon={Flag} title="Hoàn thành" />
            <dl className="grid gap-2 text-xs">
              <Item
                label="Dung sai vị trí"
                value={
                  s.completionTolerances?.positionM != null ? `${s.completionTolerances?.positionM} m` : '—'
                }
              />
              <Item
                label="Dung sai hướng"
                value={
                  s.completionTolerances?.headingDeg != null ? `${s.completionTolerances?.headingDeg}°` : '—'
                }
              />
              <span className="flex items-center gap-1.5 pt-1 text-muted-foreground">
                <Gauge className="size-3.5" />
                {(s.speedZones ?? [])
                  .map((z) => `${ZONE_LABELS[z.zoneCode] ?? z.zoneCode} ${z.limitKmh}`)
                  .join(' · ') || 'Theo giới hạn hệ thống'}
                {(s.speedZones ?? []).length > 0 ? ' km/h' : ''}
              </span>
            </dl>
          </Card>
        </div>
      </div>

      <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex flex-wrap items-end justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-card/90 px-3 py-1.5 text-xs text-muted-foreground shadow-sm max-sm:hidden">
          <Lock className="size-3" aria-hidden /> Chỉ xem · Giữ chuột giữa để kéo · Ctrl + lăn chuột để phóng
          to / thu nhỏ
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

function Card({ rect, className, children }: { rect: Rect; className?: string; children: ReactNode }) {
  return (
    <div
      data-canvas-node
      className={cn(
        'absolute flex flex-col overflow-hidden rounded-[1.75rem] bg-card p-4 shadow-sm',
        className,
      )}
      style={place(rect)}
    >
      {children}
    </div>
  );
}

function CardTitle({ icon: Icon, title, aside }: { icon: typeof Flag; title: string; aside?: string }) {
  return (
    <span className="mb-2 flex items-center gap-2">
      <span className="grid size-8 flex-none place-items-center rounded-full bg-secondary">
        <Icon className="size-4" />
      </span>
      <span className="flex-1 text-sm font-semibold">{title}</span>
      {aside ? <span className="text-[11px] text-muted-foreground">{aside}</span> : null}
    </span>
  );
}

function Item({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="grid min-w-0 gap-0.5">
      <dt className="text-[10px] text-muted-foreground">{label}</dt>
      <dd className={cn('truncate', mono && 'font-mono text-[11px]')}>{value}</dd>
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
