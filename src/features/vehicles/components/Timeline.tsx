import {
  ArrowLeft,
  ArrowRight,
  Ellipsis,
  LoaderCircle,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/shared/utils/cn';

import type { ActionDraftState } from '../hooks/useActionDraft';
import type { ActionStep, ActionType, StepMotion, VehicleModel } from '../types';
import { emptyStep, isBroken, MAX_STEPS, swapped } from '../utils/actionDraft';
import {
  actionDuration,
  RESTORE_SEC,
  stepDuration,
  stepStarts,
  type PlaybackClock,
} from '../utils/actionTimeline';
import { actionTool } from '../utils/actionTools';

const SPEEDS = [0.5, 1, 2];
/** Kéo dính mỗi 0,1 giây. */
const STEP = 0.1;
const MAX_SEC = 120;
const round = (t: number) => Math.round(Math.min(Math.max(t, 0), MAX_SEC) / STEP) / Math.round(1 / STEP);
const show = (t: number) => t.toLocaleString('vi-VN', { maximumFractionDigits: 1 });

type Part = 'move' | 'start' | 'end';

interface TimelineProps {
  editor: ActionDraftState;
  clock: PlaybackClock;
  types: readonly ActionType[];
  model: VehicleModel;
  saving: boolean;
  onPlay: (fromStep: number) => void;
  onSave: () => void;
  onClose: () => void;
}

/** Dòng thời gian của hoạt động đang soạn: bước xếp nối nhau, thanh chuyển động kéo để đổi lúc bắt đầu và thời lượng. */
export function Timeline({ editor, clock, types, model, saving, onPlay, onSave, onClose }: TimelineProps) {
  const track = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  /** Đang kéo thì giữ nguyên tỉ lệ, không thì thanh co giãn ngay dưới con trỏ. */
  const [frozen, setFrozen] = useState<number | null>(null);
  const playback = useSyncExternalStore(clock.subscribe, clock.get);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { draft, open, errors } = editor;
  if (!draft) return null;
  const { steps } = draft;
  const starts = stepStarts(steps);
  const total = actionDuration(steps);
  const scale = frozen ?? Math.min(Math.max((width - 112) / Math.max(total, 2), 64), 260);
  const started = playback.total > 0;

  function setSteps(next: ActionStep[], at: number) {
    editor.edit({ steps: next });
    editor.focus({ step: Math.min(Math.max(at, 0), next.length - 1), motion: null });
  }

  function seek(e: PointerEvent<HTMLDivElement>) {
    const ruler = e.currentTarget;
    const to = (x: number) => clock.show(steps, (x - ruler.getBoundingClientRect().left) / scale);
    to(e.clientX);
    ruler.setPointerCapture(e.pointerId);
    const move = (m: globalThis.PointerEvent) => to(m.clientX);
    ruler.addEventListener('pointermove', move);
    const stop = () => {
      ruler.removeEventListener('pointermove', move);
      ruler.removeEventListener('pointerup', stop);
      ruler.removeEventListener('pointercancel', stop);
    };
    ruler.addEventListener('pointerup', stop);
    ruler.addEventListener('pointercancel', stop);
  }

  return (
    <section
      aria-label="Dòng thời gian"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="flex items-center gap-1 border-b border-border px-2 py-1.5">
        <IconButton
          label="Bước trước"
          disabled={!started || playback.step === 0}
          onClick={() => clock.seek(starts[(playback.step < 0 ? steps.length : playback.step) - 1] ?? 0)}
        >
          <SkipBack aria-hidden />
        </IconButton>
        <Button
          type="button"
          size="sm"
          onClick={() => (started ? clock.toggle() : onPlay(0))}
          title="Phím cách"
        >
          {playback.playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          {playback.playing ? 'Dừng' : 'Chạy thử'}
        </Button>
        <IconButton
          label="Bước sau"
          disabled={!started || playback.step < 0 || playback.step === steps.length - 1}
          onClick={() => clock.seek(starts[playback.step + 1] ?? 0)}
        >
          <SkipForward aria-hidden />
        </IconButton>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="w-12 px-0 font-mono"
          aria-label={`Tốc độ ${playback.speed} lần, bấm để đổi`}
          title="Tốc độ"
          onClick={() => clock.setSpeed(SPEEDS[(SPEEDS.indexOf(playback.speed) + 1) % SPEEDS.length] ?? 1)}
        >
          ×{playback.speed.toLocaleString('vi-VN')}
        </Button>
        {started ? (
          <IconButton label="Về tư thế gốc" onClick={() => clock.stop()}>
            <X aria-hidden />
          </IconButton>
        ) : null}
        <span
          className={cn(
            'min-w-0 flex-1 truncate px-2 text-sm font-semibold max-sm:text-transparent',
            !draft.title && 'font-normal text-muted-foreground',
            errors.title && 'text-destructive',
          )}
        >
          {draft.title || 'Hoạt động chưa đặt tên'}
        </span>
        <span className="font-mono text-xs text-muted-foreground max-sm:hidden">
          {show(Math.min(playback.time, total))}/{show(total)} s
        </span>
        <Button type="button" size="sm" disabled={!editor.dirty || saving} onClick={onSave} title="Ctrl+S">
          {saving ? <LoaderCircle className="animate-spin" aria-hidden /> : null} Lưu
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>
          Đóng
        </Button>
      </div>

      <div ref={track} className="min-h-0 flex-1 overflow-auto px-3 pb-2">
        <div className="relative" style={{ width: total * scale + 104 }}>
          <div
            role="slider"
            aria-label="Tua"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={Math.min(playback.time, total)}
            aria-valuetext={`${show(playback.time)} giây`}
            tabIndex={0}
            onPointerDown={seek}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
              e.preventDefault();
              clock.show(steps, playback.time + (e.key === 'ArrowRight' ? STEP : -STEP));
            }}
            className="sticky top-0 z-10 h-6 cursor-pointer touch-none bg-card text-[0.625rem] text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{ width: total * scale }}
          >
            {Array.from({ length: Math.floor(total) + 1 }, (_, i) => (
              <span
                key={i}
                className="absolute bottom-0 h-2 border-l border-border pl-1 font-mono leading-none"
                style={{ left: i * scale }}
              >
                {i}
              </span>
            ))}
          </div>

          <ol className="m-0 flex list-none p-0">
            {steps.map((s, i) => (
              <StepBlock
                key={i}
                step={s}
                index={i}
                count={steps.length}
                scale={scale}
                editor={editor}
                types={types}
                model={model}
                active={i === open.step}
                bad={Object.keys(errors).some((k) => k.startsWith(`steps[${i}]`))}
                onFreeze={(on) => setFrozen(on ? scale : null)}
                onPlay={() => onPlay(i)}
                onMove={(by) => setSteps(swapped(steps, i, by), i + by)}
                onDelete={() =>
                  setSteps(
                    steps.filter((_, j) => j !== i),
                    i - 1,
                  )
                }
              />
            ))}
            <li className="pl-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={steps.length >= MAX_STEPS}
                onClick={() => setSteps([...steps, emptyStep()], steps.length)}
              >
                <Plus aria-hidden /> Bước
              </Button>
            </li>
          </ol>

          {started ? (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-brand"
              style={{ left: Math.min(playback.time, total) * scale }}
            />
          ) : null}
        </div>
        {playback.time > total ? (
          <p className="text-xs text-muted-foreground">
            {playback.time >= total + RESTORE_SEC ? 'Đã chạy xong.' : 'Đang về chỗ cũ.'}
          </p>
        ) : null}
      </div>
    </section>
  );
}

interface StepBlockProps {
  step: ActionStep;
  index: number;
  count: number;
  scale: number;
  editor: ActionDraftState;
  types: readonly ActionType[];
  model: VehicleModel;
  active: boolean;
  bad: boolean;
  onFreeze: (on: boolean) => void;
  onPlay: () => void;
  onMove: (by: 1 | -1) => void;
  onDelete: () => void;
}

function StepBlock({
  step,
  index,
  count,
  scale,
  editor,
  types,
  model,
  active,
  bad,
  onFreeze,
  onPlay,
  onMove,
  onDelete,
}: StepBlockProps) {
  const duration = stepDuration(step);
  return (
    <li
      style={{ width: duration * scale }}
      onClick={() => !active && editor.focus({ step: index, motion: null })}
      className={cn(
        'shrink-0 overflow-hidden rounded-[0.625rem] border',
        active ? 'border-foreground/40 bg-muted/40' : 'border-border',
        bad && 'border-destructive',
      )}
    >
      <div className="flex items-center gap-1 px-1.5 pt-1">
        <button
          type="button"
          aria-current={active ? 'step' : undefined}
          aria-label={`Mở bước ${index + 1}`}
          onClick={() => editor.focus({ step: index, motion: null })}
          className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full bg-muted font-mono text-[0.625rem]"
        >
          {index + 1}
        </button>
        <input
          value={step.caption}
          maxLength={500}
          placeholder="Chú thích học viên đọc"
          aria-label={`Chú thích bước ${index + 1}`}
          autoComplete="off"
          onFocus={() => !active && editor.focus({ step: index, motion: null })}
          onChange={(e) => editor.editStep(index, { caption: e.target.value }, 'caption')}
          className="h-6 min-w-0 flex-1 rounded-md bg-transparent px-1 text-xs outline-none placeholder:text-muted-foreground focus:bg-card focus:ring-1 focus:ring-ring"
        />
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Việc khác với bước ${index + 1}`}
            className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Ellipsis className="size-3.5" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onPlay}>
              <Play aria-hidden /> Chạy từ bước này
            </DropdownMenuItem>
            <DropdownMenuItem disabled={index === 0} onSelect={() => onMove(-1)}>
              <ArrowLeft aria-hidden /> Đưa lên trước
            </DropdownMenuItem>
            <DropdownMenuItem disabled={index === count - 1} onSelect={() => onMove(1)}>
              <ArrowRight aria-hidden /> Đưa ra sau
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" disabled={count === 1} onSelect={onDelete}>
              <Trash2 aria-hidden /> Xoá bước
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="grid min-h-8 gap-1 py-1">
        {(step.motions ?? []).map((m, j) => (
          <MotionBar
            key={j}
            motion={m}
            type={types.find((t) => t.code === m.typeCode)}
            stepDuration={duration}
            scale={scale}
            active={active && editor.open.motion === j}
            bad={
              isBroken(m, model) ||
              Object.keys(editor.errors).some((k) => k.startsWith(`steps[${index}].motions[${j}]`))
            }
            onOpen={() => editor.focus({ step: index, motion: j })}
            onFreeze={onFreeze}
            onChange={(patch, field) => editor.editMotionAt({ step: index, motion: j }, patch, field)}
          />
        ))}
      </div>
    </li>
  );
}

interface MotionBarProps {
  motion: StepMotion;
  type: ActionType | undefined;
  stepDuration: number;
  scale: number;
  active: boolean;
  bad: boolean;
  onOpen: () => void;
  onFreeze: (on: boolean) => void;
  onChange: (patch: Partial<StepMotion>, field: string) => void;
}

/** Thanh của một chuyển động: kéo giữa đổi lúc bắt đầu, kéo hai đầu đổi thời lượng. */
function MotionBar({
  motion: m,
  type,
  stepDuration: whole,
  scale,
  active,
  bad,
  onOpen,
  onFreeze,
  onChange,
}: MotionBarProps) {
  const { short, icon: Icon } = actionTool(m.typeCode, type?.name ?? m.typeCode);
  // Nhãn, tô sáng để 0 là tới hết bước; animation có sẵn thì thời lượng theo file
  const untilEnd = m.durationSec === 0 && (m.typeCode === 'LABEL' || m.typeCode === 'HIGHLIGHT');
  const fixed = m.typeCode === 'CLIP';
  const length = untilEnd ? whole - m.delaySec : m.durationSec;

  function change(part: Part, from: { delay: number; length: number }, by: number) {
    if (part === 'move') return onChange({ delaySec: round(from.delay + by) }, 'delaySec');
    if (part === 'end')
      return onChange({ durationSec: Math.max(round(from.length + by), STEP) }, 'durationSec');
    const end = from.delay + from.length;
    const delaySec = Math.min(round(from.delay + by), round(end - STEP));
    onChange({ delaySec, durationSec: round(end - delaySec) }, 'delaySec');
  }

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    e.stopPropagation();
    const bar = e.currentTarget;
    const part = ((e.target as HTMLElement).dataset.part as Part | undefined) ?? 'move';
    const from = { delay: m.delaySec, length };
    const x = e.clientX;
    let moved = false;
    onOpen();
    bar.setPointerCapture(e.pointerId);
    const move = (p: globalThis.PointerEvent) => {
      if (!moved && Math.abs(p.clientX - x) < 3) return;
      if (!moved) onFreeze(true);
      moved = true;
      latest.current(part, from, (p.clientX - x) / scale);
    };
    const stop = () => {
      bar.removeEventListener('pointermove', move);
      bar.removeEventListener('pointerup', stop);
      bar.removeEventListener('pointercancel', stop);
      if (moved) onFreeze(false);
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', stop);
    bar.addEventListener('pointercancel', stop);
  }
  // Sửa bản nháp dựa trên lần vẽ mới nhất, hàm bắt lúc nhấn chuột đã cũ sau lần sửa đầu
  const latest = useRef(change);
  useLayoutEffect(() => {
    latest.current = change;
  });

  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const by = e.key === 'ArrowRight' ? STEP : -STEP;
    if (!e.shiftKey) change('move', { delay: m.delaySec, length }, by);
    else if (!fixed) change('end', { delay: m.delaySec, length }, by);
  }

  const grip = 'absolute inset-y-0 w-2 cursor-ew-resize';
  return (
    <button
      type="button"
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      aria-pressed={active}
      aria-label={`${short}, bắt đầu ${show(m.delaySec)} giây, kéo dài ${untilEnd ? 'tới hết bước' : `${show(length)} giây`}`}
      title="Kéo để đổi lúc bắt đầu, kéo hai đầu để đổi thời lượng"
      style={{ marginLeft: m.delaySec * scale, width: Math.max(length * scale - 2, 14) }}
      className={cn(
        'relative flex h-6 cursor-grab touch-none items-center gap-1 overflow-hidden rounded-[0.375rem] px-2.5 text-[0.6875rem] font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing',
        active ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-input',
        untilEnd && 'border border-dashed border-muted-foreground',
        bad && 'ring-1 ring-destructive',
      )}
    >
      {fixed ? null : <span data-part="start" className={cn(grip, 'left-0')} />}
      <Icon className="pointer-events-none size-3 shrink-0" aria-hidden />
      <span className="pointer-events-none truncate">{short}</span>
      <span className="pointer-events-none ml-auto font-mono opacity-70">{untilEnd ? '' : show(length)}</span>
      {fixed ? null : <span data-part="end" className={cn(grip, 'right-0')} />}
    </button>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      className="size-8"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
