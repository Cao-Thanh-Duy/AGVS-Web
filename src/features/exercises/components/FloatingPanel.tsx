import { GripHorizontal, Maximize2, Minimize2, Minus, Square, X } from 'lucide-react';
import {
  useEffect,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';

import { cn } from '@/shared/utils/cn';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type PanelMode = 'normal' | 'collapsed' | 'maximized';

const GAP = 12;
const MIN_W = 320;
const MIN_H = 220;
/** Rộng nhất 60rem để dòng chữ không quá dài; cao nhất là chiều cao khung sơ đồ. */
const MAX_W = 960;
const HEADER_H = 52;

/** Cạnh / góc đang kéo để đổi cỡ: n (trên), s (dưới), e (phải), w (trái) hoặc góc ghép hai cạnh. */
type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/** Vùng bắt chuột ở viền: dải mỏng dọc mỗi cạnh, ô vuông ở 4 góc (góc nằm trên cạnh để ưu tiên kéo chéo). */
const EDGES: { edge: Edge; className: string; label: string }[] = [
  { edge: 'n', className: 'inset-x-4 top-0 h-1.5 cursor-ns-resize', label: 'Kéo cạnh trên để đổi chiều cao' },
  {
    edge: 's',
    className: 'inset-x-4 bottom-0 h-1.5 cursor-ns-resize',
    label: 'Kéo cạnh dưới để đổi chiều cao',
  },
  {
    edge: 'w',
    className: 'inset-y-4 left-0 w-1.5 cursor-ew-resize',
    label: 'Kéo cạnh trái để đổi chiều rộng',
  },
  {
    edge: 'e',
    className: 'inset-y-4 right-0 w-1.5 cursor-ew-resize',
    label: 'Kéo cạnh phải để đổi chiều rộng',
  },
  { edge: 'nw', className: 'top-0 left-0 size-4 cursor-nwse-resize', label: 'Kéo góc để đổi cỡ' },
  { edge: 'ne', className: 'top-0 right-0 size-4 cursor-nesw-resize', label: 'Kéo góc để đổi cỡ' },
  { edge: 'sw', className: 'bottom-0 left-0 size-4 cursor-nesw-resize', label: 'Kéo góc để đổi cỡ' },
  { edge: 'se', className: 'right-0 bottom-0 size-5 cursor-nwse-resize', label: 'Kéo góc để đổi cỡ' },
];

interface FloatingPanelProps {
  title: string;
  /** Khung chứa (khung node map): panel chỉ di chuyển / đổi cỡ trong khung này. */
  boundsRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  /** Sơ đồ mở lại panel (bấm node) thì đặt về 'normal' nếu đang thu gọn. */
  mode: PanelMode;
  onModeChange: (mode: PanelMode) => void;
  /** Chừa phía trên (px) cho thanh chức năng của sơ đồ khi xem toàn màn hình. */
  topInset?: number;
  children: ReactNode;
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));

/**
 * Cửa sổ nổi trên node map: kéo thanh tiêu đề để di chuyển, kéo bất kỳ cạnh / góc nào để đổi cỡ (rộng 320 – 960 px,
 * cao 220 px – chiều cao khung, không ra ngoài khung), nút thu gọn (chỉ còn thanh
 * tiêu đề), phóng to (đầy khung) / thu nhỏ lại, đóng. Bấm đúp thanh tiêu đề cũng phóng to / thu nhỏ.
 * Vị trí và cỡ giữ nguyên khi chuyển sang giai đoạn khác (panel không dựng lại).
 */
export function FloatingPanel({
  title,
  boundsRef,
  onClose,
  mode,
  onModeChange: setMode,
  topInset = GAP,
  children,
}: FloatingPanelProps) {
  // null = chưa kéo lần nào: neo góc trên phải bằng CSS; lần kéo đầu tiên đo vị trí thật làm điểm xuất phát
  const [rect, setRect] = useState<Rect | null>(null);
  const [drag, setDrag] = useState<{
    id: number;
    kind: 'move' | Edge;
    sx: number;
    sy: number;
    start: Rect;
  } | null>(null);

  // Khung đổi cỡ (thoát toàn màn hình, thu cửa sổ): co bảng lại và kéo vào trong khung, giữ nguyên nếu vẫn vừa
  useEffect(() => {
    const frame = boundsRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(() => {
      const bw = frame.clientWidth;
      const bh = frame.clientHeight;
      setRect((r) => {
        if (!r) return r;
        const w = clamp(Math.min(r.w, bw - GAP * 2), MIN_W, MAX_W);
        const h = clamp(Math.min(r.h, bh - topInset - GAP), MIN_H, bh);
        const x = clamp(r.x, 0, bw - w);
        const y = clamp(r.y, 0, bh - h);
        return w === r.w && h === r.h && x === r.x && y === r.y ? r : { x, y, w, h };
      });
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, [boundsRef, topInset]);

  const begin = (kind: 'move' | Edge, e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || mode === 'maximized') return;
    if (kind === 'move' && (e.target as HTMLElement).closest('button')) return;
    const panel = e.currentTarget.closest('section');
    if (!panel) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // con trỏ đã nhả: vẫn kéo được trong panel
    }
    const start = rect ?? {
      x: panel.offsetLeft,
      y: panel.offsetTop,
      w: panel.offsetWidth,
      h: panel.offsetHeight,
    };
    setRect(start);
    setDrag({ id: e.pointerId, kind, sx: e.clientX, sy: e.clientY, start });
  };

  const move = (e: ReactPointerEvent) => {
    if (!drag || drag.id !== e.pointerId) return;
    const frame = boundsRef.current;
    if (!frame) return;
    const bw = frame.clientWidth;
    const bh = frame.clientHeight;
    const dx = e.clientX - drag.sx;
    const dy = e.clientY - drag.sy;
    const s0 = drag.start;
    if (drag.kind === 'move') {
      const h = mode === 'collapsed' ? HEADER_H : s0.h;
      setRect({ ...s0, x: clamp(s0.x + dx, 0, bw - s0.w), y: clamp(s0.y + dy, 0, bh - h) });
    } else {
      const next = { ...s0 };
      const edge = drag.kind;
      if (edge.includes('e')) next.w = clamp(s0.w + dx, MIN_W, Math.min(MAX_W, bw - s0.x));
      if (edge.includes('w')) {
        // kéo cạnh trái: cạnh phải đứng yên
        next.w = clamp(s0.w - dx, MIN_W, Math.min(MAX_W, s0.x + s0.w));
        next.x = s0.x + s0.w - next.w;
      }
      if (edge.includes('s')) next.h = clamp(s0.h + dy, MIN_H, bh - s0.y);
      if (edge.includes('n')) {
        next.h = clamp(s0.h - dy, MIN_H, s0.y + s0.h);
        next.y = s0.y + s0.h - next.h;
      }
      setRect(next);
    }
  };

  const end = (e: ReactPointerEvent) => {
    if (drag?.id === e.pointerId) setDrag(null);
  };

  const maximized = mode === 'maximized';
  const collapsed = mode === 'collapsed';
  const style = maximized
    ? { left: GAP, top: topInset, right: GAP, bottom: GAP }
    : rect
      ? { left: rect.x, top: rect.y, width: rect.w, height: collapsed ? HEADER_H : rect.h }
      : {
          right: GAP,
          top: topInset,
          width: `min(28rem, calc(100% - ${GAP * 2}px))`,
          ...(collapsed ? { height: HEADER_H } : { bottom: 64 }),
        };

  return (
    <section
      role="dialog"
      aria-label={title}
      style={style}
      className="absolute z-20 flex flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl"
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <header
        onPointerDown={(e) => begin('move', e)}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          setMode(maximized ? 'normal' : 'maximized');
        }}
        className={cn(
          'flex h-[52px] flex-none items-center gap-2 border-b border-border pr-2 pl-3 select-none',
          maximized ? 'cursor-default' : 'cursor-grab active:cursor-grabbing',
          collapsed && 'border-b-0',
        )}
      >
        <GripHorizontal className="size-4 flex-none text-muted-foreground" aria-hidden />
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</p>
        <HeaderButton
          label={collapsed ? 'Mở rộng bảng' : 'Thu gọn bảng'}
          onClick={() => setMode(collapsed ? 'normal' : 'collapsed')}
        >
          {collapsed ? <Square className="size-3.5" aria-hidden /> : <Minus className="size-4" aria-hidden />}
        </HeaderButton>
        <HeaderButton
          label={maximized ? 'Thu nhỏ bảng' : 'Phóng to bảng'}
          onClick={() => setMode(maximized ? 'normal' : 'maximized')}
        >
          {maximized ? (
            <Minimize2 className="size-4" aria-hidden />
          ) : (
            <Maximize2 className="size-4" aria-hidden />
          )}
        </HeaderButton>
        <HeaderButton label="Đóng bảng chỉnh" onClick={onClose}>
          <X className="size-4" aria-hidden />
        </HeaderButton>
      </header>

      {collapsed ? null : (
        <>
          <div data-panel-body className="min-h-0 flex-1 overflow-y-auto p-3">
            {children}
          </div>
          {maximized ? null : (
            <>
              {/* dấu kéo nhìn thấy ở góc dưới phải; mọi cạnh / góc đều kéo được */}
              <span
                aria-hidden
                className="pointer-events-none absolute right-1 bottom-1 size-5 rounded-br-[1.25rem] bg-[linear-gradient(135deg,transparent_50%,var(--color-tree)_50%,var(--color-tree)_58%,transparent_58%,transparent_70%,var(--color-tree)_70%,var(--color-tree)_78%,transparent_78%)]"
              />
              {EDGES.map(({ edge, className, label }) => (
                <span
                  key={edge}
                  role="separator"
                  aria-label={label}
                  title={label}
                  onPointerDown={(e) => begin(edge, e)}
                  className={cn('absolute z-10 touch-none', className)}
                />
              ))}
            </>
          )}
        </>
      )}
    </section>
  );
}

function HeaderButton({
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
      className="grid size-8 flex-none cursor-pointer place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </button>
  );
}
