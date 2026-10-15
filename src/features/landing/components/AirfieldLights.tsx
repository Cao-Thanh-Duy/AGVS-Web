import { useEffect, useRef } from 'react';

import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

import styles from './AirfieldLights.module.css';

type Rgb = readonly [number, number, number];
type Pt = readonly [number, number]; // toạ độ tương đối 0..1 theo khung canvas

interface Ribbon {
  color: Rgb;
  curve: readonly [Pt, Pt, Pt, Pt]; // bezier bậc 3
  width: number; // độ rộng bó sợi, px CSS
  strands: number;
  speed: number;
  lights: number; // số đèn chạy dọc tim bó (0 = không có)
}

// Màu lấy theo đèn sân bay thật: xanh lá = tim đường lăn, xanh dương = mép, vàng = biển báo
const GREEN: Rgb = [46, 229, 157];
const BLUE: Rgb = [76, 125, 255];
const AMBER: Rgb = [255, 199, 44];

const RIBBONS: readonly Ribbon[] = [
  {
    color: BLUE,
    curve: [
      [0.48, 1.08],
      [0.54, 0.6],
      [0.62, 0.12],
      [1.08, -0.02],
    ],
    width: 150,
    strands: 30,
    speed: 0.6,
    lights: 0,
  },
  {
    color: GREEN,
    curve: [
      [0.4, 1.12],
      [0.53, 0.72],
      [0.58, 0.2],
      [1.08, 0.08],
    ],
    width: 80,
    strands: 22,
    speed: 0.9,
    lights: 26,
  },
  {
    color: AMBER,
    curve: [
      [0.55, 1.08],
      [0.78, 0.9],
      [0.84, 0.55],
      [1.1, 0.45],
    ],
    width: 36,
    strands: 12,
    speed: 0.7,
    lights: 0,
  },
];

const SEGMENTS = 90;

function bezier(c: Ribbon['curve'], t: number, w: number, h: number) {
  const [a, b, d, e] = c;
  const u = 1 - t;
  const k0 = u * u * u,
    k1 = 3 * u * u * t,
    k2 = 3 * u * t * t,
    k3 = t * t * t;
  const x = (k0 * a[0] + k1 * b[0] + k2 * d[0] + k3 * e[0]) * w;
  const y = (k0 * a[1] + k1 * b[1] + k2 * d[1] + k3 * e[1]) * h;
  // đạo hàm → pháp tuyến để dàn sợi sang hai bên
  const dx = 3 * (u * u * (b[0] - a[0]) + 2 * u * t * (d[0] - b[0]) + t * t * (e[0] - d[0])) * w;
  const dy = 3 * (u * u * (b[1] - a[1]) + 2 * u * t * (d[1] - b[1]) + t * t * (e[1] - d[1])) * h;
  const len = Math.hypot(dx, dy) || 1;
  return { x, y, nx: -dy / len, ny: dx / len };
}

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  // Màn hẹp: thu bó sợi lại cho khỏi tràn
  const scale = Math.min(1, w / 1100);

  for (const r of RIBBONS) {
    const [cr, cg, cb] = r.color;
    for (let s = 0; s < r.strands; s++) {
      const lane = s / (r.strands - 1) - 0.5;
      ctx.strokeStyle = `rgba(${cr},${cg},${cb},${0.07 + 0.2 * (1 - Math.abs(lane) * 2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= SEGMENTS; i++) {
        const t = i / SEGMENTS;
        const p = bezier(r.curve, t, w, h);
        // sợi "thở" theo sóng sin để bó sáng chuyển động như vệt đèn phơi sáng
        const wave = 0.65 + 0.35 * Math.sin(t * 5 + time * r.speed + s * 0.35);
        const off = lane * r.width * scale * wave * (0.35 + t);
        const x = p.x + p.nx * off;
        const y = p.y + p.ny * off;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Hàng đèn tim đường lăn chạy dọc bó — to dần về phía người xem (phối cảnh)
    for (let k = 0; k < r.lights; k++) {
      const t = (k / r.lights + time * 0.012 * r.speed) % 1;
      const p = bezier(r.curve, t, w, h);
      const size = (1 + 3.2 * (1 - t)) * scale;
      ctx.fillStyle = `rgba(${cr},${cg},${cb},0.16)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size * 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(235,255,245,0.9)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, size * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** Nền hero: vệt đèn sân đỗ ban đêm. Dừng vẽ khi khuất màn hình / người dùng tắt chuyển động. */
export function AirfieldLights() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let frame = 0;
    let visible = true;
    const start = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2); // chặn DPR 3 trên điện thoại cho đỡ nóng máy
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reducedMotion) draw(ctx, w, h, 4);
    };

    const loop = (now: number) => {
      frame = 0;
      if (!visible) return;
      draw(ctx, w, h, (now - start) / 1000);
      frame = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible && !reducedMotion && !frame) frame = requestAnimationFrame(loop);
    });
    io.observe(canvas);

    if (!reducedMotion) frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />;
}
