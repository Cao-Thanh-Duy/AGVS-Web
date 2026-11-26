import { MEDIA } from '@/shared/constants/media';

import { SEVERITY_LABELS, type SessionViolation, type Severity, type TelemetrySample } from '../types';
import { formatElapsed } from '../utils/format';

/** Năm mức độ lỗi, nhạt → đậm; MAJOR và SEVERE không dùng chung màu để chú thích không trùng. */
const SEVERITY_COLOR: Record<Severity, string> = {
  MINOR: 'var(--c-info)',
  MAJOR: 'var(--c-light-amber)',
  SEVERE: 'var(--c-accent-from)',
  SERIOUS: 'var(--c-accent-to)',
  CRITICAL: 'var(--c-error)',
};

/**
 * Vùng sân đỗ mà ảnh MEDIA.apronMap phủ (toạ độ thế giới Unity, mét) — chụp lại ảnh thì sửa ở đây.
 * Ảnh 4200 × 2700 = 3 px / mét, +z lên trên.
 */
const APRON_MAP_BOUNDS = { minX: -450, maxX: 950, minZ: -350, maxZ: 550 } as const;

const W = 640;
const H = 420;
/** Lề quanh đường chạy và khung nhỏ nhất (mét): xe chỉ đi vài chục mét vẫn thấy được cảnh sân đỗ xung quanh. */
const MARGIN_M = 25;
const MIN_SPAN_M = 120;

interface TrackMapProps {
  samples: readonly TelemetrySample[];
  violations: readonly SessionViolation[];
  /** Vi phạm đang chọn ở dòng thời gian: vẽ vòng nổi bật. */
  highlight?: SessionViolation | null;
}

const inMap = (x: number, z: number) =>
  x >= APRON_MAP_BOUNDS.minX &&
  x <= APRON_MAP_BOUNDS.maxX &&
  z >= APRON_MAP_BOUNDS.minZ &&
  z <= APRON_MAP_BOUNDS.maxZ;

/**
 * Đường chạy của phiên (x, z trên sân đỗ) kèm điểm vi phạm, đặt trên bản đồ sân đỗ TSN chụp từ Unity.
 * Khung cắt quanh đường chạy và giữ tỉ lệ x : z để quãng đường không méo; trục z hướng lên như bản đồ.
 * Đường chạy nằm ngoài vùng ảnh (sân đỗ khác) thì vẽ trên nền trơn.
 */
export function TrackMap({ samples, violations, highlight }: TrackMapProps) {
  const marks = violations.filter((v) => v.x != null && v.z != null);
  const xs = [...samples.map((s) => s.x), ...marks.map((v) => v.x as number)];
  const zs = [...samples.map((s) => s.z), ...marks.map((v) => v.z as number)];
  if (xs.length === 0) return null;

  // Khung thế giới: bao đường chạy + lề, nới cho đủ tỉ lệ W : H
  const loX = Math.min(...xs) - MARGIN_M;
  const hiX = Math.max(...xs) + MARGIN_M;
  const loZ = Math.min(...zs) - MARGIN_M;
  const hiZ = Math.max(...zs) + MARGIN_M;
  const spanX = Math.max(hiX - loX, MIN_SPAN_M, ((hiZ - loZ) * W) / H);
  const minX = (loX + hiX) / 2 - spanX / 2;
  const maxZ = (loZ + hiZ) / 2 + (spanX * H) / W / 2;

  const scale = W / spanX;
  const px = (x: number) => (x - minX) * scale;
  const py = (z: number) => (maxZ - z) * scale;
  const line = samples.map((s) => `${px(s.x).toFixed(1)},${py(s.z).toFixed(1)}`).join(' ');
  const first = samples[0];
  const last = samples[samples.length - 1];
  const onMap = xs.every((x, i) => inMap(x, zs[i] as number));
  const b = APRON_MAP_BOUNDS;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Đường chạy của phiên${onMap ? ' trên bản đồ sân đỗ' : ''} với ${marks.length} điểm vi phạm`}
      className="w-full rounded-lg border bg-surface"
    >
      {onMap ? (
        <image
          href={MEDIA.apronMap}
          x={px(b.minX)}
          y={py(b.maxZ)}
          width={(b.maxX - b.minX) * scale}
          height={(b.maxZ - b.minZ) * scale}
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
      <polyline points={line} fill="none" stroke="var(--c-ink)" strokeWidth={2.5} strokeLinejoin="round" />
      {first ? (
        <circle cx={px(first.x)} cy={py(first.z)} r={6} fill="var(--c-ok)" stroke="#fff" strokeWidth={2} />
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
