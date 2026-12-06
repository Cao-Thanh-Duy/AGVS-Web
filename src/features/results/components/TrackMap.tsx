import { Maximize, Minimize, Minus, Plus, Scan } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

import { cn } from '@/shared/utils/cn';

import { SEVERITY_LABELS, type SessionViolation, type Severity, type TelemetrySample } from '../types';
import type { ApronMap } from '../utils/apronMaps';
import { formatElapsed } from '../utils/format';
import type { StageSpan } from '../utils/stageSpans';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

/** Năm mức độ lỗi, nhạt → đậm; MAJOR và SEVERE không dùng chung màu để chú thích không trùng. */
const SEVERITY_COLOR: Record<Severity, string> = {
  MINOR: 'var(--c-info)',
  MAJOR: 'var(--c-light-amber)',
  SEVERE: 'var(--c-accent-from)',
  SERIOUS: 'var(--c-accent-to)',
  CRITICAL: 'var(--c-error)',
};

const W = 640;
/** Khung thường thấp hơn bản trước ~30 % (Duy 28/11: bản đồ to quá); toàn màn hình thì theo tỉ lệ màn hình. */
const H_DEFAULT = 300;
/** Lề quanh đường chạy và khung nhỏ nhất (mét): xe chỉ đi vài chục mét vẫn thấy được cảnh sân đỗ xung quanh. */
const MARGIN_M = 25;
const MIN_SPAN_M = 120;
/** Khung mở đầu nhỏ hơn khung vừa khít đường chạy 20 % (Duy 27/11): thấy thêm sân đỗ xung quanh. */
const DEFAULT_ZOOM = 0.8;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 12;
const STEP = 1.4;

interface TrackMapProps {
  samples: readonly TelemetrySample[];
  violations: readonly SessionViolation[];
  /** Vi phạm đang chọn ở dòng thời gian: vẽ vòng nổi bật. */
  highlight?: SessionViolation | null;
  /** Bản đồ cảnh bài (pickApronMap); không có thì vẽ trên nền trơn. */
  map?: ApronMap | null;
  /** Khoảng thời gian từng giai đoạn (stageSpans): bấm / giữ nút giai đoạn để tô phần đường của giai đoạn đó. */
  stages?: readonly StageSpan[];
}

interface View {
  zoom: number;
  /** Tâm khung (toạ độ thế giới, mét). */
  cx: number;
  cz: number;
}

const BUTTON =
  'grid size-8 place-items-center rounded-full bg-card/90 text-foreground shadow-sm ring-1 ring-border backdrop-blur hover:bg-card disabled:opacity-40';

/**
 * Đường chạy của phiên (x, z trên sân đỗ) kèm điểm vi phạm, đặt trên bản đồ cảnh bài chụp từ Unity (tools/apron-maps).
 * Giữ tỉ lệ x : z để quãng đường không méo; trục z hướng lên như bản đồ. Phóng to / thu nhỏ bằng nút hoặc Ctrl + lăn
 * chuột quanh con trỏ (như sơ đồ giai đoạn W-08), kéo để di chuyển, bấm đúp về khung ban đầu; ký hiệu giữ nguyên cỡ.
 * Phần khung ra ngoài vùng ảnh để nền trơn; đường chạy không chạm vùng ảnh nào (sân đỗ khác) thì bỏ ảnh.
 */
export function TrackMap({ samples, violations, highlight, map, stages = [] }: TrackMapProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [ratio, setRatio] = useState(H_DEFAULT / W);
  const H = fullscreen ? W * ratio : H_DEFAULT;
  // Giai đoạn đang tô (Duy 28/11): giữ chuột trên nút thì tô tạm, bấm thì giữ chọn (bấm lại để bỏ)
  const [selected, setSelected] = useState<number | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  const activeStage = stages.find((st) => st.stageNumber === (held ?? selected)) ?? null;

  const marks = violations.filter((v) => v.x != null && v.z != null);
  const xs = [...samples.map((s) => s.x), ...marks.map((v) => v.x as number)];
  const zs = [...samples.map((s) => s.z), ...marks.map((v) => v.z as number)];

  // Khung vừa khít: bao đường chạy + lề, nới cho đủ tỉ lệ W : H
  const loX = xs.length ? Math.min(...xs) - MARGIN_M : 0;
  const hiX = xs.length ? Math.max(...xs) + MARGIN_M : 0;
  const loZ = zs.length ? Math.min(...zs) - MARGIN_M : 0;
  const hiZ = zs.length ? Math.max(...zs) + MARGIN_M : 0;
  const fitSpan = Math.max(hiX - loX, MIN_SPAN_M, ((hiZ - loZ) * W) / H);
  const home: View = { zoom: DEFAULT_ZOOM, cx: (loX + hiX) / 2, cz: (loZ + hiZ) / 2 };

  const [view, setView] = useState<View>(home);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; view: View } | null>(null);
  const spanX = fitSpan / view.zoom;
  const scale = W / spanX;
  const minX = view.cx - spanX / 2;
  const maxZ = view.cz + (spanX * H) / W / 2;
  const px = (x: number) => (x - minX) * scale;
  const py = (z: number) => (maxZ - z) * scale;

  /** Phóng quanh một điểm của khung (toạ độ viewBox), mặc định là giữa khung; điểm dưới con trỏ đứng yên. */
  const zoomBy = (factor: number, at = { x: W / 2, y: H / 2 }) =>
    setView((v) => {
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom * factor));
      const span = fitSpan / v.zoom;
      const s = W / span;
      const wx = v.cx - span / 2 + at.x / s;
      const wz = v.cz + (span * H) / W / 2 - at.y / s;
      const k = v.zoom / zoom;
      return { zoom, cx: wx + (v.cx - wx) * k, cz: wz + (v.cz - wz) * k };
    });

  // Ctrl + lăn chuột: listener không passive để chặn trình duyệt phóng cả trang; lăn thường vẫn cuộn trang
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15, {
        x: ((e.clientX - r.left) / r.width) * W,
        y: ((e.clientY - r.top) / r.height) * H,
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === boxRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // Toàn màn hình: khung bản đồ lấy đúng tỉ lệ vùng còn lại (trừ hàng nút giai đoạn) để không có viền trống
  useEffect(() => {
    const el = svgRef.current?.parentElement;
    if (!fullscreen || !el) return;
    const ro = new ResizeObserver(([e]) => {
      if (e && e.contentRect.width > 0) setRatio(e.contentRect.height / e.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fullscreen]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void boxRef.current?.requestFullscreen();
  };

  if (xs.length === 0) return null;

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.button !== 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, view };
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const metersPerPx = fitSpan / d.view.zoom / e.currentTarget.getBoundingClientRect().width;
    setView({
      ...d.view,
      cx: d.view.cx - (e.clientX - d.x) * metersPerPx,
      cz: d.view.cz + (e.clientY - d.y) * metersPerPx,
    });
  };
  const endDrag = () => {
    drag.current = null;
  };

  const toPoints = (list: readonly TelemetrySample[]) =>
    list.map((s) => `${px(s.x).toFixed(1)},${py(s.z).toFixed(1)}`).join(' ');
  const line = toPoints(samples);
  // Phần đường của giai đoạn đang tô, kèm mẫu ngay trước để nối liền với giai đoạn trước
  const stageLine = activeStage
    ? toPoints(
        samples.filter(
          (s, i) =>
            (s.t >= activeStage.from && s.t <= activeStage.to) ||
            (s.t < activeStage.from && (samples[i + 1]?.t ?? -1) >= activeStage.from),
        ),
      )
    : null;
  const first = samples[0];
  const last = samples[samples.length - 1];
  const b = map?.bounds;
  const onMap =
    !!b &&
    xs.some(
      (x, i) => x >= b.minX && x <= b.maxX && (zs[i] as number) >= b.minZ && (zs[i] as number) <= b.maxZ,
    );

  return (
    <div
      ref={boxRef}
      className={cn(
        'overflow-hidden rounded-2xl border-4 border-card bg-surface shadow-sm ring-1 ring-border',
        fullscreen && 'flex flex-col rounded-none border-0',
      )}
    >
      {stages.length > 0 ? (
        <div
          className="flex flex-wrap items-center gap-1.5 border-b border-border bg-card px-3 py-2"
          role="group"
          aria-label="Tô đường chạy theo giai đoạn"
        >
          <span className="mr-1 text-xs text-muted-foreground">Giai đoạn</span>
          {stages.map((st) => {
            const on = activeStage?.stageNumber === st.stageNumber;
            return (
              <button
                key={st.stageNumber}
                type="button"
                aria-pressed={selected === st.stageNumber}
                onClick={() => setSelected((cur) => (cur === st.stageNumber ? null : st.stageNumber))}
                onPointerDown={() => setHeld(st.stageNumber)}
                onPointerUp={() => setHeld(null)}
                onPointerLeave={() => setHeld(null)}
                onPointerCancel={() => setHeld(null)}
                title={`${formatElapsed(st.from)} – ${formatElapsed(st.to)}`}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs ring-1 transition-colors select-none',
                  on
                    ? 'bg-brand text-white ring-brand'
                    : 'bg-surface text-foreground ring-border hover:bg-surface-2',
                )}
              >
                <span className="font-semibold tabular-nums">{st.stageNumber}</span>
                {st.scenarioCode ? (
                  <span className="font-mono">{scenarioDisplayCode(st.scenarioCode)}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
      <div className={cn('relative', fullscreen && 'min-h-0 flex-1')}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Đường chạy của phiên${onMap ? ' trên bản đồ sân đỗ' : ''} với ${marks.length} điểm vi phạm`}
          className={cn(
            'block w-full cursor-grab touch-none select-none active:cursor-grabbing',
            fullscreen && 'h-full',
          )}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onDoubleClick={() => setView(home)}
        >
          {onMap && map ? (
            <image
              href={map.image}
              x={px(map.bounds.minX)}
              y={py(map.bounds.maxZ)}
              width={(map.bounds.maxX - map.bounds.minX) * scale}
              height={(map.bounds.maxZ - map.bounds.minZ) * scale}
              preserveAspectRatio="none"
            />
          ) : null}
          {/* viền trắng dưới nét đậm để đường chạy nổi trên cả mặt bê tông lẫn vạch sơn */}
          <polyline
            points={line}
            fill="none"
            stroke="#fff"
            strokeOpacity={0.9}
            strokeWidth={6}
            strokeLinejoin="round"
          />
          <polyline
            points={line}
            fill="none"
            stroke="var(--c-ink)"
            strokeOpacity={activeStage ? 0.35 : 1}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          {stageLine ? (
            <>
              <polyline
                points={stageLine}
                fill="none"
                stroke="#fff"
                strokeWidth={9}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <polyline
                points={stageLine}
                fill="none"
                stroke="var(--c-accent)"
                strokeWidth={5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </>
          ) : null}
          {first ? (
            <circle
              cx={px(first.x)}
              cy={py(first.z)}
              r={6}
              fill="var(--c-ok)"
              stroke="#fff"
              strokeWidth={2}
            />
          ) : null}
          {last ? (
            <rect
              x={px(last.x) - 6}
              y={py(last.z) - 6}
              width={12}
              height={12}
              fill="var(--c-ink)"
              stroke="#fff"
              strokeWidth={2}
            />
          ) : null}
          {marks.map((v, i) => {
            const active = highlight === v;
            return (
              <g key={`${v.atSec}-${i}`}>
                {active ? (
                  <circle
                    cx={px(v.x as number)}
                    cy={py(v.z as number)}
                    r={13}
                    fill="none"
                    stroke="var(--c-ink)"
                    strokeWidth={2.5}
                  />
                ) : null}
                <circle
                  cx={px(v.x as number)}
                  cy={py(v.z as number)}
                  r={active ? 8 : 6}
                  fill={SEVERITY_COLOR[v.severity]}
                  stroke="#fff"
                  strokeWidth={1.5}
                >
                  <title>{`${formatElapsed(v.atSec)} · ${SEVERITY_LABELS[v.severity]}${v.feedbackMessage ? ` · ${v.feedbackMessage}` : ''}`}</title>
                </circle>
              </g>
            );
          })}
        </svg>
        <div className="absolute top-3 right-3 flex flex-col gap-1.5" role="group" aria-label="Phóng bản đồ">
          <button
            type="button"
            className={BUTTON}
            onClick={() => zoomBy(STEP)}
            disabled={view.zoom >= MAX_ZOOM}
            aria-label="Phóng to"
          >
            <Plus className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={BUTTON}
            onClick={() => zoomBy(1 / STEP)}
            disabled={view.zoom <= MIN_ZOOM}
            aria-label="Thu nhỏ"
          >
            <Minus className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={BUTTON}
            onClick={() => setView(home)}
            aria-label="Về khung ban đầu"
          >
            <Scan className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={BUTTON}
            onClick={toggleFullscreen}
            aria-label={fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
          >
            {fullscreen ? (
              <Minimize className="size-4" aria-hidden />
            ) : (
              <Maximize className="size-4" aria-hidden />
            )}
          </button>
        </div>
        <p className="pointer-events-none absolute bottom-2 left-3 rounded-full bg-card/85 px-2.5 py-1 text-[11px] text-muted-foreground backdrop-blur">
          Kéo để di chuyển · Ctrl + lăn chuột để phóng · {Math.round((view.zoom / DEFAULT_ZOOM) * 100)}%
        </p>
      </div>
    </div>
  );
}

/** Chú thích ký hiệu dưới bản đồ; mỗi mức độ kèm số điểm đang hiện. */
export function TrackLegend({ violations }: { violations: readonly SessionViolation[] }) {
  const counts = violations.reduce<Partial<Record<Severity, number>>>((m, v) => {
    if (v.x != null && v.z != null) m[v.severity] = (m[v.severity] ?? 0) + 1;
    return m;
  }, {});
  return (
    <ul
      aria-label="Chú thích đường chạy"
      className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"
    >
      <li className="inline-flex items-center gap-2">
        <span aria-hidden className="size-3 rounded-full bg-[var(--c-ok)] ring-2 ring-white" />
        Xuất phát
      </li>
      <li className="inline-flex items-center gap-2">
        <span aria-hidden className="size-3 bg-[var(--c-ink)] ring-2 ring-white" />
        Kết thúc
      </li>
      <li className="inline-flex items-center gap-2">
        <span aria-hidden className="h-[3px] w-5 rounded-full bg-[var(--c-ink)]" />
        Đường xe đã chạy
      </li>
      {(Object.keys(SEVERITY_COLOR) as Severity[]).map((s) => (
        <li key={s} className="inline-flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-full" style={{ background: SEVERITY_COLOR[s] }} />
          {SEVERITY_LABELS[s]}
          {counts[s] ? <span className="tabular-nums">({counts[s]})</span> : null}
        </li>
      ))}
    </ul>
  );
}
