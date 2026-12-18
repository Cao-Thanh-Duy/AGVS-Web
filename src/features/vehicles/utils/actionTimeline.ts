import type { ActionStep, StepMotion } from '../types';

// Thời gian của một hoạt động, không đụng three.js nên trang soạn dùng được mà không kéo theo gói 3D.
// Cùng luật với bản mô phỏng (MotionMath, PartDemoPlayer): đổi ở đây thì đổi cả bên Unity.

/** Chạy hết các bước thì mọi mảnh về chỗ cũ trong khoảng này (giây). */
export const RESTORE_SEC = 0.7;

/** Đèn chớp như đèn nhận biết trên xe: 4 nhịp 0,08 giây rồi nghỉ, mỗi chu kỳ 1 giây. */
const STROBE = { on: 0.08, beat: 0.16, beats: 4 };

export const stepDuration = (s: ActionStep) =>
  Math.max(
    (s.motions ?? []).reduce((end, m) => Math.max(end, m.delaySec + m.durationSec), 0) + s.holdSec,
    s.minDurationSec,
  );

export const actionDuration = (steps: readonly ActionStep[]) =>
  steps.reduce((sum, s) => sum + stepDuration(s), 0);

/** Giây bắt đầu của từng bước. */
export function stepStarts(steps: readonly ActionStep[]): number[] {
  let at = 0;
  return steps.map((s) => {
    const start = at;
    at += stepDuration(s);
    return start;
  });
}

/** Bước đang chạy tại giây `time`; -1 khi đã hết các bước (đang trả về chỗ cũ). */
export function stepAt(steps: readonly ActionStep[], time: number): number {
  if (time >= actionDuration(steps)) return -1;
  return stepStarts(steps).findLastIndex((start) => time >= start);
}

/** Nhịp chuyển động, k từ 0 tới 1. Giá trị lạ coi như êm. */
export const eased = (ease: unknown, k: number) => (ease === 'LINEAR' ? k : (1 - Math.cos(Math.PI * k)) / 2);

/** Đèn sáng hay tắt sau `elapsed` giây. Hết thời lượng: nháy / chớp tắt, bật / tắt giữ nguyên tới hết hoạt động. */
export function lampOn(mode: unknown, elapsed: number, duration: number, blinkHz: number): boolean {
  if (mode === 'ON') return true;
  if (mode === 'OFF' || elapsed >= duration) return false;
  if (mode === 'STROBE') {
    const t = elapsed % 1;
    return t < STROBE.beat * STROBE.beats && t % STROBE.beat < STROBE.on;
  }
  return (elapsed * blinkHz) % 1 < 0.5;
}

/** Nhãn, tô sáng để thời lượng 0 thì hiện tới hết bước. */
export function shownDuring(m: StepMotion, stepTime: number): boolean {
  return stepTime >= m.delaySec && (m.durationSec === 0 || stepTime < m.delaySec + m.durationSec);
}

export interface PlaybackState {
  steps: readonly ActionStep[];
  time: number;
  /** Gồm cả lúc trả về chỗ cũ. */
  total: number;
  /** -1 khi đang trả về chỗ cũ hoặc chưa có bước. */
  step: number;
  playing: boolean;
  speed: number;
  /** Giây có khung khoá của clip trong model (do khung 3D tính), thanh chạy thử đánh dấu. */
  keyframes: readonly number[];
}

const IDLE: PlaybackState = {
  steps: [],
  time: 0,
  total: 0,
  step: -1,
  playing: false,
  speed: 1,
  keyframes: [],
};

type KeyframesOf = (steps: readonly ActionStep[]) => number[];

/**
 * Đồng hồ chạy thử. Nằm ngoài React vì đổi mỗi khung hình: khung 3D đọc để đặt tư thế, thanh điều khiển nghe bằng `useSyncExternalStore`.
 */
export class PlaybackClock {
  private state = IDLE;
  private readonly listeners = new Set<() => void>();
  private keyframesOf: KeyframesOf | null = null;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  readonly get = () => this.state;

  private set(patch: Partial<PlaybackState>) {
    const next = { ...this.state, ...patch };
    if (patch.steps && patch.steps !== this.state.steps)
      next.keyframes = this.keyframesOf?.(patch.steps) ?? [];
    this.state = { ...next, step: stepAt(next.steps, next.time) };
    for (const listener of this.listeners) listener();
  }

  /** Nạp hoạt động và chạy, từ đầu hoặc từ một bước. */
  play(steps: readonly ActionStep[], fromStep = 0) {
    if (steps.length === 0) return this.stop();
    this.set({
      steps,
      total: actionDuration(steps) + RESTORE_SEC,
      time: stepStarts(steps)[fromStep] ?? 0,
      playing: true,
    });
  }
  toggle() {
    const { playing, time, total } = this.state;
    if (total > 0) this.set(time >= total ? { time: 0, playing: true } : { playing: !playing });
  }
  seek(time: number) {
    this.set({ time: Math.min(Math.max(time, 0), this.state.total), playing: false });
  }
  /** Dừng ở một thời điểm của hoạt động (tua trên dòng thời gian khi chưa chạy). */
  show(steps: readonly ActionStep[], time: number) {
    const total = actionDuration(steps) + RESTORE_SEC;
    this.set({ steps, total, time: Math.min(Math.max(time, 0), total - RESTORE_SEC), playing: false });
  }
  /** Khung 3D nạp model xong thì báo cách tính khung khoá; gỡ model thì null. */
  setKeyframes(keyframesOf: KeyframesOf | null) {
    this.keyframesOf = keyframesOf;
    this.set({ keyframes: keyframesOf?.(this.state.steps) ?? [] });
  }
  setSpeed(speed: number) {
    this.set({ speed });
  }
  /** Bỏ hoạt động đang chạy, model về tư thế gốc. Tốc độ giữ cho lần sau. */
  stop() {
    this.set({ ...IDLE, speed: this.state.speed });
  }
  tick(seconds: number) {
    const { playing, time, total, speed } = this.state;
    if (!playing) return;
    const next = time + seconds * speed;
    this.set(next >= total ? { time: total, playing: false } : { time: next });
  }
}
