import { Pause, Play, RotateCcw, SkipBack, SkipForward, X } from 'lucide-react';
import { useSyncExternalStore } from 'react';

import { Button } from '@/components/ui/button';

import { stepStarts, type PlaybackClock } from '../utils/actionTimeline';

const SPEEDS = [0.5, 1, 2];
const seconds = (t: number) =>
  t.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Chạy thử ngay trên khung 3D, cùng nội dung học viên thấy: chú thích từng bước, dừng, tua, đổi tốc độ. */
export function PlaybackBar({
  clock,
  captionOnly,
}: {
  clock: PlaybackClock;
  /** Dòng thời gian đã có nút chạy, tua: chỉ còn chú thích như học viên thấy. */
  captionOnly?: boolean;
}) {
  const s = useSyncExternalStore(clock.subscribe, clock.get);
  if (s.total === 0) return null;
  const step = s.steps[s.step];
  const starts = stepStarts(s.steps);
  const ended = s.time >= s.total;
  return (
    <div
      role="group"
      aria-label="Chạy thử hoạt động"
      className="absolute inset-x-3 bottom-3 mx-auto grid max-w-2xl gap-2 rounded-3xl border border-border bg-card p-3"
    >
      <p className="min-h-5 px-1 text-sm" aria-live="polite">
        {step ? (
          <>
            <b>
              Bước {s.step + 1}/{s.steps.length}.
            </b>{' '}
            {step.caption || <span className="text-muted-foreground">Chưa có chú thích</span>}
            {step.note ? <span className="block text-xs text-muted-foreground">{step.note}</span> : null}
          </>
        ) : (
          <span className="text-muted-foreground">{ended ? 'Đã chạy xong.' : 'Đang về chỗ cũ.'}</span>
        )}
      </p>
      {captionOnly ? null : (
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label="Bước trước"
            title="Bước trước"
            disabled={s.step === 0}
            onClick={() => clock.seek(starts[(s.step < 0 ? starts.length : s.step) - 1] ?? 0)}
          >
            <SkipBack aria-hidden />
          </Button>
          <Button
            size="icon"
            className="size-9"
            aria-label={ended ? 'Chạy lại' : s.playing ? 'Tạm dừng' : 'Chạy tiếp'}
            onClick={() => clock.toggle()}
          >
            {ended ? <RotateCcw aria-hidden /> : s.playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label="Bước sau"
            title="Bước sau"
            disabled={s.step < 0 || s.step === starts.length - 1}
            onClick={() => clock.seek(starts[s.step + 1] ?? 0)}
          >
            <SkipForward aria-hidden />
          </Button>
          <div className="relative mx-2 flex min-w-0 flex-1 items-center">
            <input
              type="range"
              min={0}
              max={s.total}
              step={0.01}
              value={s.time}
              aria-label="Thời gian"
              aria-valuetext={`${seconds(s.time)} trên ${seconds(s.total)} giây${s.keyframes.length ? `, ${s.keyframes.length} khung khoá` : ''}`}
              onChange={(e) => clock.seek(Number(e.target.value))}
              className="w-full min-w-0 cursor-pointer accent-primary"
            />
            {/* Khung khoá của clip trong model; lề 8 px = nửa nút kéo của thanh trượt */}
            {s.keyframes.map((t) => (
              <span
                key={t}
                aria-hidden
                className="pointer-events-none absolute -top-1.5 size-1.5 -translate-x-1/2 rotate-45 bg-brand"
                style={{ left: `calc(8px + (100% - 16px) * ${Math.min(t / s.total, 1)})` }}
              />
            ))}
          </div>
          <span className="w-20 shrink-0 text-right font-mono text-xs text-muted-foreground max-sm:hidden">
            {seconds(s.time)}/{seconds(s.total)} s
          </span>
          <Button
            size="sm"
            variant="ghost"
            className="w-12 font-mono"
            aria-label={`Tốc độ ${s.speed} lần, bấm để đổi`}
            title="Tốc độ"
            onClick={() => clock.setSpeed(SPEEDS[(SPEEDS.indexOf(s.speed) + 1) % SPEEDS.length] ?? 1)}
          >
            ×{s.speed.toLocaleString('vi-VN')}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label="Đóng chạy thử"
            title="Đóng chạy thử"
            onClick={() => clock.stop()}
          >
            <X aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );
}
