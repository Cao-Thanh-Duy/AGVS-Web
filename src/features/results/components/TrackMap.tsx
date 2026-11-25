import { SEVERITY_LABELS, type SessionViolation, type TelemetrySample } from '../types';
import { formatElapsed } from '../utils/format';

const SEVERITY_COLOR = {
  MINOR: 'var(--c-info)',
  MAJOR: 'var(--c-light-amber)',
  SEVERE: 'var(--c-light-amber)',
  SERIOUS: 'var(--c-accent)',
  CRITICAL: 'var(--c-error)',
} as const;
const SIZE = 480;
const PAD = 24;

interface TrackMapProps {
  samples: readonly TelemetrySample[];
  violations: readonly SessionViolation[];
}

/**
 * Đường chạy của phiên (x, z trên sân đỗ) kèm điểm vi phạm. Vẽ SVG thuần, giữ tỉ lệ x : z
 * để quãng đường không bị méo; trục z hướng lên như bản đồ.
 */
export function TrackMap({ samples, violations }: TrackMapProps) {
  const marks = violations.filter((v) => v.x != null && v.z != null);
  const xs = [...samples.map((s) => s.x), ...marks.map((v) => v.x as number)];
  const zs = [...samples.map((s) => s.z), ...marks.map((v) => v.z as number)];
  if (xs.length === 0)
    return <p className="text-sm text-muted-foreground">Phiên này chưa có dữ liệu đường chạy.</p>;

  const minX = Math.min(...xs);
  const minZ = Math.min(...zs);
  const span = Math.max(Math.max(...xs) - minX, Math.max(...zs) - minZ, 1);
  const scale = (SIZE - PAD * 2) / span;
  const px = (x: number) => PAD + (x - minX) * scale;
  const py = (z: number) => SIZE - PAD - (z - minZ) * scale;
  const line = samples.map((s) => `${px(s.x).toFixed(1)},${py(s.z).toFixed(1)}`).join(' ');
  const first = samples[0];
  const last = samples[samples.length - 1];

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={`Đường chạy của phiên với ${marks.length} điểm vi phạm`}
      className="w-full max-w-xl rounded-lg border bg-surface"
    >
      <polyline points={line} fill="none" stroke="var(--c-ink)" strokeWidth={2} strokeLinejoin="round" />
      {first ? <circle cx={px(first.x)} cy={py(first.z)} r={5} fill="var(--c-ok)" /> : null}
      {last ? (
        <rect x={px(last.x) - 5} y={py(last.z) - 5} width={10} height={10} fill="var(--c-ink)" />
      ) : null}
      {marks.map((v, i) => (
        <circle
          key={`${v.atSec}-${i}`}
          cx={px(v.x as number)}
          cy={py(v.z as number)}
          r={6}
          fill={SEVERITY_COLOR[v.severity]}
          stroke="#fff"
          strokeWidth={1.5}
        >
          <title>{`${formatElapsed(v.atSec)} · ${SEVERITY_LABELS[v.severity]}${v.feedbackMessage ? ` · ${v.feedbackMessage}` : ''}`}</title>
        </circle>
      ))}
    </svg>
  );
}
