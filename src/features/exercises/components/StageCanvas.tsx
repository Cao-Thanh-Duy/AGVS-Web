import {
  Clock,
  CloudSun,
  Flag,
  Gauge,
  ListChecks,
  LoaderCircle,
  Maximize,
  Minimize,
  Scan,
  Minus,
  Plus,
  Scale,
  Trash2,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { GROUP_LABELS, type Scenario } from '@/features/scenarios';
import type { ScoringSettings, WeatherPreset } from '@/features/simulation-settings';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { LessonPreview } from '@/shared/components/LessonPreview';
import { cn } from '@/shared/utils/cn';

import { useCanvasView } from '@/shared/hooks/useCanvasView';
import { CONDITION_LABELS, FAULT_LABELS, type ExerciseStageInput } from '../types';
import type { StageContinuity } from '../utils/continuity';
import {
  newStage,
  normalizeConditions,
  renumber,
  stageSpeedCap,
  stageWeightRange,
  type Draft,
  type Errors,
} from '../utils/draft';
import {
  contentSize,
  linkEdge,
  plusRect,
  stageBox,
  stageEdges,
  type Orientation,
  type Rect,
} from '@/shared/utils/stageLayout';

import { FloatingPanel, type PanelMode } from '@/shared/components/FloatingPanel';
import { ScenarioPicker } from './ScenarioPicker';
import { StageCard } from './StageCard';
import { StageCompletion, StageRules } from './StageRules';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

interface StageCanvasProps {
  draft: Draft;
  vehicleId: string;
  scenarios: ReadonlyMap<string, Scenario>;
  presets: readonly WeatherPreset[];
  scoring: ScoringSettings | undefined;
  errors: Errors;
  readOnly: boolean;
  orientation: Orientation;
  onStagesChange: (stages: ExerciseStageInput[]) => void;
  /** Mở bảng chỉnh đúng giai đoạn / nhóm từ ngoài (danh sách vấn đề của trang soạn bài); n tăng mỗi lần yêu cầu. */
  focusRequest?: StageFocus | null;
  /** Thanh hiện ở đầu sơ đồ khi xem toàn màn hình: tên bài, bố cục, Lưu nháp / Nộp duyệt (trang soạn bài truyền vào). */
  fullscreenBar?: ReactNode;
  /** Bài chưa có xe: hộp thêm giai đoạn đưa người soạn về tab Thông tin chọn xe. */
  onPickVehicle?: () => void;
  /** Liền mạch giữa các giai đoạn (GĐ3): nét nối chỗ không khớp tô vàng + nút xem chỗ lệch. */
  continuity?: readonly StageContinuity[];
}

/** Nhóm trong bảng chỉnh giai đoạn: 5 nhóm của tab Thiết lập (id `stage-<i>-sec-<nhóm>` ở StageCard), tab Quy tắc, tab Hoàn thành. */
export type Section = 'start' | 'route' | 'steps' | 'fault' | 'weather' | 'rules' | 'completion';

/** Yêu cầu mở bảng chỉnh: giai đoạn, nhóm, id phần tử cần cuộn tới (tuỳ chọn). */
export interface StageFocus {
  stage: number;
  section: Section;
  anchor?: string;
  n: number;
}

type PanelTab = 'setup' | 'rules' | 'completion';
const tabOf = (s: Section): PanelTab => (s === 'rules' || s === 'completion' ? s : 'setup');
const TABS: [PanelTab, string][] = [
  ['setup', 'Thiết lập'],
  ['rules', 'Quy tắc'],
  ['completion', 'Hoàn thành'],
];

const place = (r: Rect) => ({ left: r.x, top: r.y, width: r.w, height: r.h });

/**
 * W-08 bước 2 dạng node map (SRS 3.6.1): mỗi giai đoạn là một cụm node nối nhau, bấm node để chỉnh ở bảng bên phải.
 * Kéo bằng chuột giữa hoặc chuột trái trên nền trống, Ctrl + lăn chuột để phóng to / thu nhỏ mọi giai đoạn.
 */
export function StageCanvas({
  draft,
  vehicleId,
  scenarios,
  presets,
  scoring,
  errors,
  readOnly,
  orientation,
  onStagesChange,
  focusRequest,
  fullscreenBar,
  onPickVehicle,
  continuity = [],
}: StageCanvasProps) {
  const { stages } = draft;
  // cặp giai đoạn không liền mạch, theo số giai đoạn đứng trước
  const gapAfter = (n: number) => continuity.find((c) => c.fromStage === n && !c.matches);
  const branchHint = (n: number) =>
    continuity.find((c) => c.toStage === n)?.toBranch ??
    continuity.find((c) => c.fromStage === n)?.fromBranch;
  const [selected, setSelected] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  // giai đoạn đang hỏi xoá (chỉ số trong mảng)
  const [removing, setRemoving] = useState<number | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [panelMode, setPanelMode] = useState<PanelMode>('normal');
  // nhóm cần cuộn tới trong bảng chỉnh; n tăng mỗi lần bấm để bấm lại cùng nhóm vẫn cuộn
  const [focus, setFocus] = useState<{ section: Section; anchor?: string; n: number } | null>(null);
  const [tab, setTab] = useState<PanelTab>('setup');
  const [full, setFull] = useState(false);
  const size = useMemo(() => contentSize(stages.length, orientation), [stages.length, orientation]);
  const { viewportRef, view, panning, zoomIn, zoomOut, reset, fit, fitReadable, handlers } =
    useCanvasView(size);

  // vừa khung (vẫn đọc được chữ) khi mở, đổi bố cục hoặc thêm / bớt giai đoạn
  useEffect(() => {
    fitReadable();
  }, [fitReadable, orientation, stages.length, full]);

  useEffect(() => {
    if (!focus || selected == null) return;
    // effect chạy sau khi bảng chỉnh đã dựng xong nhóm cần tới. Cuộn chính vùng cuộn của bảng (scrollIntoView mượt
    // có lúc không chạy khi phải cuộn ngược lên trong khung lồng nhau)
    const id =
      focus.anchor ?? (tabOf(focus.section) === 'setup' ? `stage-${selected}-sec-${focus.section}` : null);
    const el = id ? document.getElementById(id) : null;
    const body =
      el?.closest<HTMLElement>('[data-panel-body]') ??
      frameRef.current?.querySelector<HTMLElement>('[data-panel-body]');
    if (!body) return;
    const top = el
      ? body.scrollTop + el.getBoundingClientRect().top - body.getBoundingClientRect().top - 12
      : 0;
    body.scrollTo({ top, behavior: 'smooth' });
  }, [focus, selected, tab]);

  // yêu cầu mở từ ngoài (bấm một vấn đề ở danh sách vấn đề)
  useEffect(() => {
    if (focusRequest) open(focusRequest.stage, focusRequest.section, focusRequest.anchor);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy khi có yêu cầu mới (n đổi)
  }, [focusRequest]);

  // Toàn màn hình: phủ khung sơ đồ lên cả cửa sổ và xin trình duyệt vào chế độ toàn màn hình (hộp thoại Radix vẫn
  // hiện vì vẫn ở trong trang). Thoát bằng Esc / nút, hoặc khi người dùng tự thoát toàn màn hình của trình duyệt.
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role="dialog"][data-state="open"]')) setFull(false);
    };
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onChange);
    };
  }, [full]);

  function toggleFull() {
    if (full) {
      setFull(false);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    } else {
      setFull(true);
      void document.documentElement.requestFullscreen?.().catch(() => undefined);
    }
  }

  /** Mở bảng chỉnh giai đoạn i ở đúng tab, cuộn tới nhóm section (hoặc phần tử anchor). */
  function open(i: number, section: Section, anchor?: string) {
    setSelected(i);
    setTab(tabOf(section));
    if (panelMode === 'collapsed') setPanelMode('normal');
    setFocus((f) => ({ section, anchor, n: (f?.n ?? 0) + 1 }));
  }

  const boxes = stages.map((_, i) => stageBox(i, orientation));
  const plus = plusRect(stages.length, orientation);
  const presetName = (id: string | undefined) => presets.find((p) => p.id === id)?.name ?? 'Chưa chọn';
  const current = selected != null ? stages[selected] : undefined;

  function move(index: number, delta: -1 | 1) {
    const next = [...stages];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(index + delta, 0, item);
    onStagesChange(renumber(next));
    setSelected(index + delta);
  }

  return (
    <div
      ref={frameRef}
      className={cn(
        // overflow-clip: khung không bị cuộn ngầm (scrollIntoView ở bảng chỉnh từng đẩy lệch cả khung)
        'overflow-clip bg-sidebar',
        full
          ? 'fixed inset-0 z-40 h-dvh'
          : 'relative h-[calc(100dvh-22rem)] min-h-[28rem] rounded-3xl border border-border',
      )}
    >
      <div
        ref={viewportRef}
        {...handlers}
        role="application"
        aria-label="Sơ đồ giai đoạn. Giữ chuột giữa để kéo, Ctrl và lăn chuột để phóng to hoặc thu nhỏ."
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
            <defs>
              <marker
                id="stage-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="8"
                markerHeight="8"
                orient="auto-start-reverse"
              >
                <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
              </marker>
            </defs>
            {boxes.map((box, i) => (
              <g key={i} fill="none" stroke="currentColor" strokeWidth={1.5}>
                {stageEdges(box).map((d) => (
                  <path key={d} d={d} />
                ))}
                {readOnly && i === boxes.length - 1 ? null : (
                  <path
                    d={linkEdge(box, boxes[i + 1] ?? null, plus, orientation).d}
                    strokeDasharray={
                      boxes[i + 1] ? (gapAfter(stages[i]!.stageNumber) ? '7 5' : undefined) : '4 5'
                    }
                    markerEnd="url(#stage-arrow)"
                    className={boxes[i + 1] && gapAfter(stages[i]!.stageNumber) ? 'text-chart-2' : undefined}
                    strokeWidth={boxes[i + 1] && gapAfter(stages[i]!.stageNumber) ? 2.5 : undefined}
                  />
                )}
              </g>
            ))}
          </svg>

          {stages.map((stage, i) => {
            const gap = gapAfter(stage.stageNumber);
            const next = boxes[i + 1];
            if (!gap || !next) return null;
            // giữa nét nối (đoạn thẳng M x1 y1 L x2 y2)
            const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = (
              linkEdge(boxes[i]!, next, plus, orientation).d.match(/-?[\d.]+/g) ?? []
            ).map(Number);
            return (
              <NodeButton
                key={`gap-${i}`}
                rect={{ x: (x1 + x2) / 2 - 17, y: (y1 + y2) / 2 - 17, w: 34, h: 34 }}
                onClick={() => open(i + 1, 'start')}
                label={`Giai đoạn ${gap.fromStage} và ${gap.toStage} chưa liền mạch: ${gap.differences.join('; ')}`}
                className="grid place-items-center rounded-full bg-chart-2 text-white shadow-sm"
                plain
              >
                <TriangleAlert className="size-4" aria-hidden />
              </NodeButton>
            );
          })}

          {stages.map((stage, i) => {
            const box = boxes[i]!;
            const scenario = scenarios.get(stage.scenarioId);
            const hasError = Object.keys(errors).some((k) => k.startsWith(`stages.${i}.`));
            const active = selected === i;
            const maxSpeed = stageSpeedCap(scenario);
            const steps = stage.requiredStepOrders.length;
            const pills: {
              icon: LucideIcon;
              text: string;
              muted?: boolean;
              warn?: boolean;
              onClick: () => void;
            }[] = [
              {
                icon: ListChecks,
                text: `${steps} bước bắt buộc`,
                muted: steps === 0,
                onClick: () => open(i, 'steps'),
              },
              {
                icon: TriangleAlert,
                text: stage.fault ? FAULT_LABELS[stage.fault.faultCode] : 'Không có sự cố',
                muted: !stage.fault,
                warn: Boolean(stage.fault),
                onClick: () => open(i, 'fault'),
              },
              {
                icon: CloudSun,
                text: stage.weatherChange
                  ? `${presetName(stage.startWeatherPresetId)} → ${presetName(stage.weatherChange.presetId)}`
                  : presetName(stage.startWeatherPresetId),
                onClick: () => open(i, 'weather'),
              },
              { icon: Scale, text: `${stage.rules.length} quy tắc chấm`, onClick: () => open(i, 'rules') },
            ];
            return (
              <div key={`${stage.scenarioId}-${i}`}>
                <NodeButton
                  rect={box.head}
                  onClick={() => open(i, 'start')}
                  label={`Giai đoạn ${stage.stageNumber}${scenario ? `, ${scenarioDisplayCode(scenario.code)}` : ''}${scenario?.estimatedMinutes ? `, ước tính ${scenario.estimatedMinutes} phút` : ''}. Bấm để chỉnh.`}
                  className={cn('flex items-center gap-3 rounded-full', readOnly ? 'pr-4' : 'pr-12')}
                  active={active}
                  error={hasError}
                  plain
                >
                  <span className="grid size-10 flex-none place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[0_0_0_6px_var(--color-sidebar)]">
                    {stage.stageNumber}
                  </span>
                  <span className="text-xl font-medium whitespace-nowrap">Giai đoạn {stage.stageNumber}</span>
                  <span className="truncate rounded-full bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
                    {scenario ? scenarioDisplayCode(scenario.code) : '…'}
                  </span>
                  {scenario?.estimatedMinutes ? (
                    // contract.40: thời gian ước tính của giai đoạn = của kịch bản, gồm cả xử lý sự cố
                    <span
                      className="inline-flex flex-none items-center gap-1 rounded-full bg-card px-2.5 py-1 text-[11px] text-muted-foreground"
                      title="Thời gian ước tính của giai đoạn. Quá giờ trong mô phỏng: lỗi Nặng, trừ 10 điểm."
                    >
                      <Clock className="size-3" aria-hidden />
                      {scenario.estimatedMinutes} phút
                    </span>
                  ) : null}
                  {hasError ? (
                    <span className="ml-auto flex-none rounded-full bg-destructive/12 px-2 py-0.5 text-[11px] font-semibold text-destructive">
                      Cần sửa
                    </span>
                  ) : null}
                </NodeButton>
                {readOnly ? null : (
                  // nút riêng cạnh tiêu đề (không lồng button trong button)
                  <button
                    type="button"
                    data-canvas-node
                    onClick={() => setRemoving(i)}
                    aria-label={`Xoá giai đoạn ${stage.stageNumber}`}
                    title={`Xoá giai đoạn ${stage.stageNumber}`}
                    style={place({
                      x: box.head.x + box.head.w - 42,
                      y: box.head.y + (box.head.h - 34) / 2,
                      w: 34,
                      h: 34,
                    })}
                    className="absolute grid cursor-pointer place-items-center rounded-full text-muted-foreground outline-none hover:bg-destructive/12 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                )}

                {pills.map((p, k) => (
                  <NodeButton
                    key={k}
                    rect={box.pills[k]!}
                    onClick={p.onClick}
                    label={`${p.text}, giai đoạn ${stage.stageNumber}`}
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
                  onClick={() => open(i, 'route')}
                  label={`Kịch bản ${scenario?.name ?? ''}, tuyến ${stage.routeCode}. Bấm để chỉnh.`}
                  active={active}
                  error={hasError}
                  className="flex flex-col gap-2 rounded-[1.75rem] bg-card p-4 text-left shadow-sm"
                >
                  {scenario ? (
                    <>
                      <span className="flex items-start gap-2">
                        <span className="line-clamp-2 flex-1 text-[15px] leading-snug font-medium">
                          {scenario.name}
                        </span>
                        <span className="grid size-9 flex-none place-items-center rounded-full bg-secondary">
                          <Gauge className="size-4" aria-hidden />
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {GROUP_LABELS[scenario.exerciseGroup]}
                      </span>
                      <span className="mt-auto flex items-end gap-4">
                        <Stat label="Tuyến" value={stage.routeCode || '—'} mono />
                        <Stat label="Xuất phát" value={stage.startPointCode ?? 'Nối tiếp'} mono />
                        {maxSpeed > 0 ? <Stat label="Tối đa" value={`${maxSpeed} km/h`} /> : null}
                      </span>
                    </>
                  ) : (
                    <span className="m-auto inline-flex items-center gap-2 text-sm text-muted-foreground">
                      <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải kịch bản…
                    </span>
                  )}
                </NodeButton>

                <NodeButton
                  rect={box.condition}
                  onClick={() => open(i, 'completion')}
                  label={`Điều kiện hoàn thành của giai đoạn ${stage.stageNumber}. Bấm để chỉnh.`}
                  className="flex flex-col gap-2 rounded-[1.75rem] bg-card p-4 text-left shadow-sm"
                >
                  <span className="flex items-start gap-2">
                    <span className="flex-1 text-[15px] font-medium">Điều kiện hoàn thành</span>
                    <span className="grid size-9 flex-none place-items-center rounded-full bg-secondary">
                      <Flag className="size-4" aria-hidden />
                    </span>
                  </span>
                  {stage.completionConditions.length > 0 ? (
                    <span className="flex flex-wrap gap-1.5">
                      {normalizeConditions(stage.completionConditions).map((c, k) => (
                        <span
                          key={k}
                          className="rounded-full bg-secondary px-2.5 py-1 text-[11px] leading-tight"
                        >
                          {CONDITION_LABELS[c.type]}
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="rounded-2xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                      Chưa có điều kiện, giai đoạn sẽ không kết thúc được.
                    </span>
                  )}
                </NodeButton>
              </div>
            );
          })}

          {readOnly ? null : (
            <NodeButton
              rect={stages.length === 0 ? { ...plus, w: 360 } : plus}
              onClick={() => setAdding(true)}
              label="Thêm giai đoạn"
              plain
              className={cn(
                'flex items-center gap-3',
                stages.length === 0 ? 'rounded-full bg-card pr-5 shadow-sm' : 'rounded-full',
              )}
            >
              <span className="grid size-[52px] flex-none place-items-center rounded-full border-2 border-dashed border-tree bg-card text-foreground transition-colors hover:border-foreground">
                <Plus className="size-5" aria-hidden />
              </span>
              {stages.length === 0 ? (
                <span className="text-sm font-medium">Thêm giai đoạn đầu tiên từ kịch bản</span>
              ) : null}
            </NodeButton>
          )}
        </div>
      </div>

      {errors['stages'] ? (
        <p
          role="alert"
          className={cn(
            'absolute left-1/2 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full bg-destructive px-4 py-2 text-sm text-white shadow',
            full ? 'top-20' : 'top-3',
          )}
        >
          {errors['stages']}
        </p>
      ) : null}

      <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex flex-wrap items-end justify-between gap-2">
        <p className="rounded-full bg-card/90 px-3 py-1.5 text-xs text-muted-foreground shadow-sm max-sm:hidden">
          Giữ chuột giữa để kéo · Ctrl + lăn chuột để phóng to / thu nhỏ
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
          <span className="mx-0.5 h-5 w-px bg-border" aria-hidden />
          <ToolButton label={full ? 'Thoát toàn màn hình (Esc)' : 'Toàn màn hình'} onClick={toggleFull}>
            {full ? <Minimize className="size-4" aria-hidden /> : <Maximize className="size-4" aria-hidden />}
          </ToolButton>
        </div>
      </div>

      {full && fullscreenBar ? (
        <div className="absolute top-3 left-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-2 rounded-3xl border border-border bg-card/95 p-2 pl-3 shadow-lg backdrop-blur">
          {fullscreenBar}
        </div>
      ) : null}

      {current && selected != null ? (
        <FloatingPanel
          title={`Chỉnh giai đoạn ${current.stageNumber}`}
          boundsRef={frameRef}
          mode={panelMode}
          topInset={full && fullscreenBar ? 84 : undefined}
          onModeChange={setPanelMode}
          onClose={() => setSelected(null)}
        >
          <div
            role="tablist"
            aria-label="Phần chỉnh"
            className="mb-3 flex gap-1 rounded-full bg-secondary p-1"
          >
            {TABS.map(([key, label]) => {
              const at = `stages.${selected}.`;
              const isRule = (k: string) => k === `${at}rules` || k.startsWith(`${at}rules.`);
              const isCompletion = (k: string) =>
                k === `${at}completionConditions` || k.startsWith(`${at}completionConditions.`);
              const bad = Object.keys(errors).some(
                (k) =>
                  k.startsWith(at) &&
                  (key === 'rules'
                    ? isRule(k)
                    : key === 'completion'
                      ? isCompletion(k)
                      : !isRule(k) && !isCompletion(k)),
              );
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={cn(
                    'inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    tab === key
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {label}
                  {key === 'rules' ? (
                    <span className="tabular-nums opacity-70">{current.rules.length}</span>
                  ) : null}
                  {bad ? <span className="size-1.5 rounded-full bg-destructive" aria-label="có lỗi" /> : null}
                </button>
              );
            })}
          </div>
          {tab === 'rules' ? (
            <StageRules
              index={selected}
              stage={current}
              scenario={scenarios.get(current.scenarioId)}
              presets={presets}
              scoring={scoring}
              timeOfDay={draft.timeOfDay}
              speedLimitKmh={draft.speedLimitKmh}
              errors={errors}
              readOnly={readOnly}
              onChange={(stage) => onStagesChange(stages.map((x, j) => (j === selected ? stage : x)))}
            />
          ) : tab === 'completion' ? (
            <StageCompletion
              index={selected}
              stage={current}
              errors={errors}
              readOnly={readOnly}
              onChange={(stage) => onStagesChange(stages.map((x, j) => (j === selected ? stage : x)))}
            />
          ) : (
            <>
              {scenarios.get(current.scenarioId) ? (
                <LessonPreview
                  codes={[scenarios.get(current.scenarioId)!.code]}
                  showSteps={false}
                  className="mb-3 max-w-md"
                />
              ) : null}
              <StageCard
                compact
                index={selected}
                total={stages.length}
                stage={current}
                scenario={scenarios.get(current.scenarioId)}
                presets={presets}
                errors={errors}
                readOnly={readOnly}
                onChange={(stage) => onStagesChange(stages.map((x, j) => (j === selected ? stage : x)))}
                onMove={(d) => move(selected, d)}
                onRemove={() => setRemoving(selected)}
                suggestedBranch={branchHint(current.stageNumber)}
                weightRange={stageWeightRange(scoring)}
              />
            </>
          )}
        </FloatingPanel>
      ) : null}

      <ConfirmDialog
        open={removing != null}
        onOpenChange={(o) => {
          if (!o) setRemoving(null);
        }}
        title={removing != null ? `Xoá giai đoạn ${removing + 1}?` : 'Xoá giai đoạn?'}
        description={
          removing == null
            ? ''
            : removing < stages.length - 1
              ? `Giai đoạn ${removing + 1} (${scenarioDisplayCode(scenarios.get(stages[removing]?.scenarioId ?? '')?.code) ?? 'kịch bản'}) bị bỏ khỏi bài. Các giai đoạn sau tự đôn lên: giai đoạn ${removing + 2} thành giai đoạn ${removing + 1}… Thay đổi chỉ lưu khi bấm Lưu nháp.`
              : `Giai đoạn ${removing + 1} (${scenarioDisplayCode(scenarios.get(stages[removing]?.scenarioId ?? '')?.code) ?? 'kịch bản'}) bị bỏ khỏi bài. Thay đổi chỉ lưu khi bấm Lưu nháp.`
        }
        confirmLabel="Xoá giai đoạn"
        destructive
        onConfirm={() => {
          if (removing == null) return;
          onStagesChange(renumber(stages.filter((_, j) => j !== removing)));
          // bảng chỉnh đang mở giai đoạn bị xoá thì đóng; mở giai đoạn sau thì dời theo
          setSelected((cur) => (cur == null || cur === removing ? null : cur > removing ? cur - 1 : cur));
          setRemoving(null);
        }}
      />

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Thêm giai đoạn {stages.length + 1}</DialogTitle>
            <DialogDescription>
              Chọn kịch bản định sẵn của xe đã chọn. Mọi giai đoạn trong bài phải cùng một xe.
            </DialogDescription>
          </DialogHeader>
          <ScenarioPicker
            vehicleId={vehicleId}
            stages={stages}
            stageScenarios={scenarios}
            onPickVehicle={
              onPickVehicle &&
              (() => {
                setAdding(false);
                onPickVehicle();
              })
            }
            onAdd={(scenario) => {
              onStagesChange([
                ...stages,
                newStage(stages.length + 1, scenario, presets, scoring, draft.speedLimitKmh),
              ]);
              setAdding(false);
              setSelected(stages.length);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface NodeButtonProps {
  rect: Rect;
  onClick: () => void;
  label: string;
  className?: string;
  active?: boolean;
  error?: boolean;
  /** Không viền chọn (tiêu đề, nút +). */
  plain?: boolean;
  children: ReactNode;
}

function NodeButton({ rect, onClick, label, className, active, error, plain, children }: NodeButtonProps) {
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
        error && !plain && 'ring-2 ring-destructive',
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
      <span className={cn('truncate text-sm font-medium', mono && 'font-mono')}>{value}</span>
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
