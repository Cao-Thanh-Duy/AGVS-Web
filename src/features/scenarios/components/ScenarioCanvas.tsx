import {
  ExternalLink,
  Flag,
  Gauge,
  ListChecks,
  Lock,
  Minus,
  Plus,
  Scale,
  Scan,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';

import { MISTAKE_LABELS, SEVERITY_LABELS, severityOf, useScoreRules } from '@/features/simulation-settings';
import { FloatingPanel, type PanelMode } from '@/shared/components/FloatingPanel';
import { LessonPreview } from '@/shared/components/LessonPreview';
import { ROUTES } from '@/shared/constants/routes';
import { useCanvasView } from '@/shared/hooks/useCanvasView';
import { cn } from '@/shared/utils/cn';
import { BLOCK, stageBox, stageEdges, type Rect } from '@/shared/utils/stageLayout';

import { GROUP_LABELS, ZONE_LABELS, type Scenario } from '../types';

import { FaultOptionsPanel } from './FaultOptionsPanel';
import { ScenarioEditForm, type EditSection } from './ScenarioEditForm';

export type ScenarioTab = 'info' | 'steps' | 'faults' | 'speed' | 'rules';

const TABS: [ScenarioTab, string][] = [
  ['info', 'Thông tin'],
  ['steps', 'Bước'],
  ['faults', 'Sự cố'],
  ['speed', 'Tốc độ'],
  ['rules', 'Chấm điểm'],
];

const REQUIREMENT: Record<Scenario['ruleOptions'][number]['requirement'], string> = {
  REQUIRED: 'Bắt buộc',
  OPTIONAL: 'Tuỳ chọn',
  CONDITIONAL: 'Theo điều kiện',
};

const place = (r: Rect): CSSProperties => ({ left: r.x, top: r.y, width: r.w, height: r.h });
const box = stageBox(0, 'h');
const lines = stageEdges(box);
const size = { width: BLOCK.w, height: BLOCK.h };

interface ScenarioCanvasProps {
  scenario: Scenario;
  /** Tab mở sẵn (từ nút Sửa / Sự cố của danh sách W-05); không có thì bảng chỉnh đóng. */
  initialTab?: ScenarioTab | null;
}

/**
 * Sơ đồ kịch bản (W-05 chi tiết) theo đúng khuôn sơ đồ giai đoạn của W-08 — một kịch bản là một khối: tiêu đề, 4 viên tóm tắt
 * (bước, sự cố, tốc độ, quy tắc chấm), thẻ thông tin, thẻ hoàn thành. Bấm node mở bảng chỉnh nổi; chỉ sửa phần Portal được phép
 * (mô tả, chữ bước, sự cố cho phép, vùng tốc độ, dung sai) — khung kịch bản do đội phát triển dựng sẵn (BR-09).
 */
export function ScenarioCanvas({ scenario: s, initialTab = null }: ScenarioCanvasProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<ScenarioTab | null>(initialTab);
  const [panelMode, setPanelMode] = useState<PanelMode>('normal');
  const scoring = useScoreRules();
  const { viewportRef, view, panning, zoomIn, zoomOut, reset, fit, fitReadable, handlers } =
    useCanvasView(size);

  useEffect(() => {
    fitReadable();
  }, [fitReadable]);

  const steps = useMemo(() => [...s.steps].sort((a, b) => a.order - b.order), [s.steps]);
  const zones = s.speedZones ?? [];
  const maxSpeed = Math.max(
    0,
    ...zones.map((z) => z.limitKmh),
    ...s.objectives.map((o) => o.maxSpeedKmh ?? 0),
  );
  const open = (t: ScenarioTab) => {
    setTab(t);
    if (panelMode === 'collapsed') setPanelMode('normal');
  };

  const pills: { icon: LucideIcon; text: string; tab: ScenarioTab; warn?: boolean; muted?: boolean }[] = [
    {
      icon: ListChecks,
      text: `${steps.length} bước${s.objectives.length > 1 ? ` · ${s.objectives.length} mục tiêu` : ''}`,
      tab: 'steps',
    },
    {
      icon: TriangleAlert,
      text: s.faultOptions.length > 0 ? `${s.faultOptions.length} sự cố có thể gài` : 'Không có sự cố',
      tab: 'faults',
      warn: s.faultOptions.length > 0,
      muted: s.faultOptions.length === 0,
    },
    {
      icon: Gauge,
      text:
        zones.length > 0
          ? zones.map((z) => `${ZONE_LABELS[z.zoneCode] ?? z.zoneCode} ${z.limitKmh}`).join(' · ') + ' km/h'
          : 'Tốc độ theo hệ thống',
      tab: 'speed',
    },
    { icon: Scale, text: `${s.ruleOptions.length} loại lỗi chấm`, tab: 'rules' },
  ];

  return (
    <div
      ref={frameRef}
      className="relative h-[calc(100dvh-14rem)] min-h-[30rem] overflow-clip rounded-3xl border border-border bg-sidebar"
    >
      <div
        ref={viewportRef}
        {...handlers}
        role="application"
        aria-label="Sơ đồ kịch bản. Giữ chuột giữa để kéo, Ctrl và lăn chuột để phóng to hoặc thu nhỏ."
        className={cn('absolute inset-0 touch-none select-none', panning ? 'cursor-grabbing' : 'cursor-grab')}
        style={{
          backgroundImage: 'radial-gradient(var(--color-tree) 1px, transparent 1px)',
          backgroundSize: `${22 * view.z}px ${22 * view.z}px`,
          backgroundPosition: `${view.x}px ${view.y}px`,
        }}
      >
        <div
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
            aria-hidden
          >
            <g fill="none" stroke="currentColor" strokeWidth={2}>
              {lines.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
          </svg>

          <NodeButton
            rect={box.head}
            onClick={() => open('info')}
            label={`Kịch bản ${s.code}. Bấm để chỉnh.`}
            className="flex items-center gap-3 rounded-full pr-4"
            active={tab === 'info'}
            plain
          >
            <span className="grid size-10 flex-none place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_0_6px_var(--color-sidebar)]">
              <Flag className="size-4" aria-hidden />
            </span>
            <span className="text-xl font-medium whitespace-nowrap">Kịch bản</span>
            <span className="truncate rounded-full bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
              {s.code}
            </span>
          </NodeButton>

          {pills.map((p, k) => (
            <NodeButton
              key={p.tab}
              rect={box.pills[k]!}
              onClick={() => open(p.tab)}
              label={`${p.text}. Bấm để xem.`}
              active={tab === p.tab}
              className={cn(
                'flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-xs font-medium',
                p.warn ? 'bg-chart-2 text-white' : 'bg-secondary',
                p.muted && 'text-muted-foreground',
              )}
            >
              <span
                className={cn(
                  'grid size-9 flex-none place-items-center rounded-full',
                  p.warn ? 'bg-white/20' : 'bg-card',
                )}
              >
                <p.icon className="size-4" aria-hidden />
              </span>
              <span className="truncate">{p.text}</span>
            </NodeButton>
          ))}

          <NodeButton
            rect={box.scenario}
            onClick={() => open('info')}
            label={`Thông tin kịch bản ${s.name}. Bấm để chỉnh.`}
            active={tab === 'info'}
            className="flex flex-col gap-2 rounded-[1.75rem] bg-card p-4 text-left shadow-sm"
          >
            <span className="flex items-start gap-2">
              <span className="line-clamp-2 flex-1 text-[15px] leading-snug font-medium">{s.name}</span>
              <span className="grid size-9 flex-none place-items-center rounded-full bg-secondary">
                <Gauge className="size-4" aria-hidden />
              </span>
            </span>
            <span className="text-xs text-muted-foreground">
              {GROUP_LABELS[s.exerciseGroup]} · {s.vehicleCode}
            </span>
            <span className="mt-auto flex items-end gap-4">
              <Stat label="Tuyến" value={(s.routeCodes ?? []).join(', ') || '—'} mono />
              <Stat label="Xuất phát" value={(s.startPointCodes ?? [])[0] ?? '—'} mono />
              {maxSpeed > 0 ? <Stat label="Tối đa" value={`${maxSpeed} km/h`} /> : null}
            </span>
          </NodeButton>

          <NodeButton
            rect={box.condition}
            onClick={() => open('speed')}
            label="Điều kiện hoàn thành. Bấm để chỉnh."
            active={tab === 'speed'}
            className="flex flex-col gap-2 rounded-[1.75rem] bg-card p-4 text-left shadow-sm"
          >
            <span className="flex items-start gap-2">
              <span className="flex-1 text-[15px] font-medium">Hoàn thành</span>
              <span className="grid size-9 flex-none place-items-center rounded-full bg-secondary">
                <Flag className="size-4" aria-hidden />
              </span>
            </span>
            <span className="flex flex-wrap gap-1.5">
              {s.objectives.map((o) =>
                o.targetCode ? (
                  <span
                    key={o.order}
                    className="rounded-full bg-secondary px-2.5 py-1 font-mono text-[11px] leading-tight"
                  >
                    {o.targetCode}
                  </span>
                ) : null,
              )}
              {s.completionTolerances?.positionM != null ? (
                <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] leading-tight">
                  Vị trí ±{s.completionTolerances.positionM} m
                </span>
              ) : null}
              {s.completionTolerances?.headingDeg != null ? (
                <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] leading-tight">
                  Hướng ±{s.completionTolerances.headingDeg}°
                </span>
              ) : null}
              <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] leading-tight">
                Đủ các bước
              </span>
            </span>
          </NodeButton>
        </div>
      </div>

      <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex flex-wrap items-end justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-card/90 px-3 py-1.5 text-xs text-muted-foreground shadow-sm max-sm:hidden">
          <Lock className="size-3" aria-hidden /> Khung kịch bản do đội phát triển dựng · Bấm node để xem /
          sửa phần được phép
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

      {tab ? (
        <FloatingPanel
          title={`Kịch bản ${s.code}`}
          boundsRef={frameRef}
          mode={panelMode}
          onModeChange={setPanelMode}
          onClose={() => setTab(null)}
        >
          <div
            role="tablist"
            aria-label="Phần của kịch bản"
            className="mb-3 flex flex-wrap gap-1 rounded-3xl bg-secondary p-1"
          >
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={cn(
                  'h-8 flex-1 cursor-pointer rounded-full px-3 text-xs font-semibold whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  tab === key
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'info' ? (
            <LessonPreview codes={[s.code]} showSteps={false} className="mb-4 max-w-md" />
          ) : null}
          {/* một form cho Thông tin / Bước / Tốc độ (cùng một lần lưu PUT /scenarios/{id}); ẩn khi ở tab Sự cố, Chấm điểm */}
          <div className={tab === 'info' || tab === 'steps' || tab === 'speed' ? undefined : 'hidden'}>
            <ScenarioEditForm
              scenarioId={s.id}
              section={(tab === 'steps' || tab === 'speed' ? tab : 'info') as EditSection}
              onSectionError={(sec) => setTab(sec)}
            />
          </div>
          {tab === 'faults' ? <FaultOptionsPanel scenarioId={s.id} /> : null}
          {tab === 'rules' ? (
            <div className="grid gap-3">
              <p className="text-xs text-muted-foreground">
                Loại lỗi bài học của kịch bản này ghi được (theo Unity). Mức độ tự theo điểm trừ.
              </p>
              <ul className="grid divide-y divide-border rounded-2xl border border-border">
                {s.ruleOptions.map((o) => {
                  const def = scoring.data?.rules.find((r) => r.mistakeType === o.ruleKey);
                  const penalty = o.penalty ?? def?.defaultPenalty;
                  const sev =
                    o.severity === 'CRITICAL' || def?.critical ? 'CRITICAL' : severityOf(penalty ?? 0, false);
                  return (
                    <li key={o.ruleKey} className="flex items-center gap-3 px-3 py-2 text-sm">
                      <span className="min-w-0 flex-1 truncate">
                        {MISTAKE_LABELS[o.ruleKey] ?? o.ruleKey}
                      </span>
                      <span className="text-xs text-muted-foreground">{REQUIREMENT[o.requirement]}</span>
                      <span
                        className={cn('w-24 text-right text-xs', sev === 'CRITICAL' && 'text-destructive')}
                      >
                        {SEVERITY_LABELS[sev]}
                      </span>
                      <span className="w-10 text-right font-mono">
                        {penalty != null ? `−${penalty}` : '—'}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <Link
                to={`${ROUTES.simulationSettings}?tab=penalties&vehicle=${s.vehicleId}&scenario=${s.id}`}
                className="inline-flex items-center gap-1.5 justify-self-start rounded-full bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-accent"
              >
                <ExternalLink className="size-3.5" aria-hidden /> Chỉnh điểm trừ ở Cấu hình mô phỏng
              </Link>
            </div>
          ) : null}
        </FloatingPanel>
      ) : null}
    </div>
  );
}

function NodeButton({
  rect,
  onClick,
  label,
  className,
  active,
  plain,
  children,
}: {
  rect: Rect;
  onClick: () => void;
  label: string;
  className?: string;
  active?: boolean;
  plain?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      data-canvas-node
      aria-label={label}
      title={label}
      onClick={onClick}
      style={place(rect)}
      className={cn(
        'absolute cursor-pointer overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring',
        !plain && 'transition-shadow hover:ring-2 hover:ring-foreground/15',
        !plain && active && 'ring-2 ring-foreground',
        className,
      )}
    >
      {children}
    </button>
  );
}

function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className={cn('truncate text-sm font-medium', mono && 'font-mono text-xs')}>{value}</span>
    </span>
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
