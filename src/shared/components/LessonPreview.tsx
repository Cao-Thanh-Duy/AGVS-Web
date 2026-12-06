import { useQuery } from '@tanstack/react-query';
import { Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

import { MEDIA } from '@/shared/constants/media';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';
import { cn } from '@/shared/utils/cn';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

/**
 * Hoạt cảnh xem trước của kịch bản (S-09 trong Unity): sân khấu nhìn từ trên xuống 400 × 280, vật có khoá vị trí / góc / độ mờ /
 * tỉ lệ theo thời gian, nội suy smoothstep như `PreviewActor.Evaluate`. Dữ liệu xuất từ `LessonPreviewLibrary` của Unity
 * (tools/lesson-previews) — không vẽ tay ở đây, Unity đổi hoạt cảnh thì xuất lại.
 */

type Rgba = [number, number, number, number];
/** [t, x, y, rot, alpha, scale] — toạ độ sân khấu gốc ở giữa, y hướng lên, góc độ ngược kim đồng hồ. */
type Key = [number, number, number, number, number, number];

interface Actor {
  sprite: string;
  text: string | null;
  w: number;
  h: number;
  color: Rgba;
  pivot: [number, number];
  parent: number;
  keys: Key[];
}

interface Scene {
  duration: number;
  keyTime: number;
  ground: Rgba;
  steps: [number, string][];
  actors: Actor[];
}

const W = 400;
const H = 280;
const RAD = Math.PI / 180;

function useScenes() {
  return useQuery({
    queryKey: ['shared', 'lesson-previews'] as const,
    queryFn: async () => {
      const res = await fetch(MEDIA.previews.data);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as Record<string, Scene>;
    },
    staleTime: Infinity,
  });
}

/** "S07-F16D-PushbackA320" → "S07-F16D" (khoá của dữ liệu). */
const previewKey = (scenarioCode: string) => scenarioCode.split('-').slice(0, 2).join('-');

/** Hoạt cảnh riêng của một nhánh (vd. "S05-F16D|Từ TW-01", xuất từ `LessonPreviewLibrary.BranchKeys`); không có thì hoạt cảnh chung. */
const sceneOf = (
  data: Record<string, Scene> | undefined,
  key: string | undefined,
  branch: string | null | undefined,
) => (key == null ? undefined : ((branch ? data?.[`${key}|${branch}`] : undefined) ?? data?.[key]));

function evaluate(keys: Key[], t: number): Key {
  const first = keys[0];
  if (!first) return [t, 0, 0, 0, 1, 1];
  if (t <= first[0]) return first;
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i]!;
    if (t > b[0]) continue;
    const a = keys[i - 1]!;
    const span = b[0] - a[0];
    if (span <= 1e-5) return b;
    const u = Math.min(1, Math.max(0, (t - a[0]) / span));
    const k = u * u * (3 - 2 * u);
    return [t, ...([1, 2, 3, 4, 5] as const).map((j) => a[j] + (b[j] - a[j]) * k)] as Key;
  }
  return keys[keys.length - 1]!;
}

interface World {
  x: number;
  y: number;
  rot: number;
  scale: number;
  alpha: number;
}

/**
 * Tư thế trên sân khấu của mọi vật: vật con neo vào tâm khung vật cha (uGUI anchor 0.5) rồi theo vị trí / góc / tỉ lệ vật cha.
 * Độ mờ không kế thừa (Unity tô từng Graphic riêng), nên vẽ phẳng thay vì lồng thẻ.
 */
function worldPoses(scene: Scene, t: number): World[] {
  const out: World[] = [];
  scene.actors.forEach((a, i) => {
    const [, x, y, rot, alpha, scale] = evaluate(a.keys, t);
    const p = a.parent >= 0 && a.parent < i ? out[a.parent] : undefined;
    const pa = p ? scene.actors[a.parent]! : undefined;
    if (!p || !pa) {
      out.push({ x, y, rot, scale, alpha });
      return;
    }
    // tâm khung vật cha so với điểm neo (pivot) của nó, cộng vị trí vật con — trong hệ toạ độ vật cha
    const lx = ((0.5 - pa.pivot[0]) * pa.w + x) * p.scale;
    const ly = ((0.5 - pa.pivot[1]) * pa.h + y) * p.scale;
    const c = Math.cos(p.rot * RAD);
    const s = Math.sin(p.rot * RAD);
    out.push({
      x: p.x + lx * c - ly * s,
      y: p.y + lx * s + ly * c,
      rot: p.rot + rot,
      scale: p.scale * scale,
      alpha,
    });
  });
  return out;
}

const rgba = ([r, g, b, a]: Rgba, mul = 1) =>
  `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${Math.max(0, Math.min(1, a * mul))})`;
const isWhite = ([r, g, b]: Rgba) => r > 0.99 && g > 0.99 && b > 0.99;

function ActorView({ actor: a, pose }: { actor: Actor; pose: World }) {
  const height = a.text != null ? a.h * 1.5 : a.h;
  const box: CSSProperties = {
    position: 'absolute',
    left: W / 2 + pose.x - a.pivot[0] * a.w,
    top: H / 2 - pose.y - (1 - a.pivot[1]) * height,
    width: a.w,
    height,
    transformOrigin: `${a.pivot[0] * 100}% ${(1 - a.pivot[1]) * 100}%`,
    transform: `rotate(${-pose.rot}deg) scale(${pose.scale})`,
  };
  if (a.text != null) {
    return (
      <span
        style={{
          ...box,
          color: rgba(a.color, pose.alpha),
          fontSize: Math.max(6, Math.round(a.h)),
          lineHeight: `${height}px`,
        }}
        className="flex justify-center font-semibold whitespace-nowrap"
      >
        {a.text}
      </span>
    );
  }
  if (a.sprite === '' || a.sprite === 'round') {
    return (
      <span
        style={{ ...box, background: rgba(a.color, pose.alpha), borderRadius: a.sprite === 'round' ? 3 : 0 }}
      />
    );
  }
  const src = MEDIA.previews.sprite(a.sprite.replace('icon:', 'icon-'));
  const icon = a.sprite.startsWith('icon:');
  // hình trắng giữ nguyên màu ảnh; hình có màu (icon, quầng sáng, vòng…) là nét trắng → tô bằng mask như Image.color của Unity
  if (isWhite(a.color)) {
    return (
      <img
        src={src}
        alt=""
        draggable={false}
        style={{
          ...box,
          opacity: Math.max(0, Math.min(1, a.color[3] * pose.alpha)),
          objectFit: icon ? 'contain' : 'fill',
        }}
      />
    );
  }
  const mask = `url("${src}") center / ${icon ? 'contain' : '100% 100%'} no-repeat`;
  return <span style={{ ...box, background: rgba(a.color, pose.alpha), mask, WebkitMask: mask }} />;
}

interface LessonPreviewProps {
  /** Mã kịch bản của từng giai đoạn (đủ mã hoặc "S07-F16D"); nhiều mã thì chiếu lần lượt như S-10 của Unity. */
  codes: readonly string[];
  /** Nhánh (cách làm) của từng giai đoạn, cùng thứ tự với `codes` — có hoạt cảnh riêng của nhánh thì dùng (GĐ6). */
  branches?: readonly (string | null | undefined)[];
  /** Hiện bước đang diễn ra dưới khung. */
  showSteps?: boolean;
  className?: string;
}

export function LessonPreview({ codes, branches, showSteps = true, className }: LessonPreviewProps) {
  const scenes = useScenes();
  const reduced = usePrefersReducedMotion();
  const frameRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useState(0);
  const [t, setT] = useState(0);
  const tRef = useRef(0);

  const keys = useMemo(() => codes.map(previewKey), [codes]);
  const at = Math.min(index, Math.max(0, keys.length - 1));
  const scene = sceneOf(scenes.data, keys[at], branches?.[at]);
  const playing = visible && !paused && !reduced && !!scene;

  // co sân khấu vừa trọn khung (hai bên là nền cùng màu sân)
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (!e) return;
      setFit(Math.min(e.contentRect.width / W, e.contentRect.height / H));
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting));
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!playing || !scene) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      tRef.current += (now - last) / 1000;
      last = now;
      if (tRef.current >= scene.duration) {
        tRef.current = 0;
        // hết vòng: sang giai đoạn sau (hết thì về giai đoạn đầu)
        if (keys.length > 1) setIndex((i) => (i + 1) % keys.length);
      }
      setT(tRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, scene, keys.length]);

  const time = scene ? (playing ? Math.min(t, scene.duration) : scene.keyTime) : 0;
  const poses = useMemo(() => (scene ? worldPoses(scene, time) : []), [scene, time]);
  const fade = scene && playing ? Math.max(0, Math.min(1, time / 0.25, (scene.duration - time) / 0.35)) : 1;
  const stepAt = scene ? scene.steps.reduce((idx, s, i) => (time >= s[0] ? i : idx), -1) : -1;
  const jump = (i: number) => {
    setIndex(i);
    tRef.current = 0;
    setT(0);
    setPaused(false);
  };

  return (
    <figure className={cn('grid gap-2', className)}>
      <div
        ref={frameRef}
        className="relative aspect-[10/7] w-full overflow-hidden rounded-2xl"
        style={{ background: scene ? rgba(scene.ground) : 'rgb(43, 46, 48)' }}
      >
        {scene ? (
          <div
            aria-hidden
            className="absolute top-1/2 left-1/2"
            style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${fit})` }}
          >
            <div className="absolute inset-0" style={{ opacity: fade }}>
              {scene.actors.map((a, i) => (
                <ActorView key={i} actor={a} pose={poses[i]!} />
              ))}
            </div>
          </div>
        ) : (
          <p className="absolute inset-0 grid place-items-center text-xs text-white/60">
            {scenes.isPending ? 'Đang tải hoạt cảnh…' : 'Chưa có hoạt cảnh cho kịch bản này.'}
          </p>
        )}
        <span className="absolute top-2.5 left-2.5 rounded-full bg-white/12 px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase backdrop-blur">
          Xem trước
        </span>
        {keys.length > 1 ? (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            Giai đoạn {at + 1}/{keys.length}
          </span>
        ) : null}
        {scene && !reduced ? (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Phát hoạt cảnh' : 'Tạm dừng hoạt cảnh'}
            className="absolute right-2.5 bottom-2.5 grid size-8 cursor-pointer place-items-center rounded-full bg-white/15 text-white backdrop-blur outline-none hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white"
          >
            {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
          </button>
        ) : null}
      </div>

      {keys.length > 1 ? (
        <div role="group" aria-label="Giai đoạn đang chiếu" className="flex flex-wrap gap-1.5">
          {keys.map((k, i) => (
            <button
              key={`${k}-${i}`}
              type="button"
              onClick={() => jump(i)}
              aria-pressed={i === at}
              className={cn(
                'cursor-pointer rounded-full px-2.5 py-1 font-mono text-[11px] outline-none focus-visible:ring-2 focus-visible:ring-ring',
                i === at
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground hover:text-foreground',
              )}
            >
              {i + 1} · {scenarioDisplayCode(k)}
            </button>
          ))}
        </div>
      ) : null}

      {showSteps && scene && scene.steps.length > 0 ? (
        <ol className="grid gap-1 text-xs" aria-label="Bước chính trong hoạt cảnh">
          {scene.steps.map(([, text], i) => (
            <li
              key={i}
              className={cn(
                'flex gap-2 rounded-lg px-2 py-1 transition-colors',
                i === stepAt ? 'bg-secondary font-medium text-foreground' : 'text-muted-foreground',
              )}
            >
              <span className="w-4 flex-none text-right tabular-nums">{i + 1}.</span>
              {text}
            </li>
          ))}
        </ol>
      ) : null}
    </figure>
  );
}
