import { GripHorizontal, Maximize2, Minimize2, Minus, Square, X } from 'lucide-react';
import { useState, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';

import { cn } from '@/shared/utils/cn';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Mode = 'normal' | 'collapsed' | 'maximized';

const GAP = 12;
const MIN_W = 320;
const MIN_H = 220;
const HEADER_H = 52;

interface FloatingPanelProps {
  title: string;
  /** Khung chứa (khung node map): panel chỉ di chuyển / đổi cỡ trong khung này. */
  boundsRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));

/**
 * Cửa sổ nổi trên node map: kéo thanh tiêu đề để di chuyển, kéo góc dưới phải để đổi cỡ, nút thu gọn (chỉ còn thanh
 * tiêu đề), phóng to (đầy khung) / thu nhỏ lại, đóng. Bấm đúp thanh tiêu đề cũng phóng to / thu nhỏ.
 * Vị trí và cỡ giữ nguyên khi chuyển sang giai đoạn khác (panel không dựng lại).
 */
export function FloatingPanel({ title, boundsRef, onClose, children }: FloatingPanelProps) {
  // null = chưa kéo lần nào: neo góc trên phải bằng CSS; lần kéo đầu tiên đo vị trí thật làm điểm xuất phát
  const [rect, setRect] = useState<Rect | null>(null);
  const [mode, setMode] = useState<Mode>('normal');
  const [drag, setDrag] = useState<{
    id: number;
    kind: 'move' | 'resize';
    sx: number;
    sy: number;
    start: Rect;
  } | null>(null);

  const begin = (kind: 'move' | 'resize', e: ReactPointerEvent<HTMLElement>) => {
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
      setRect({
        ...s0,
        w: clamp(s0.w + dx, MIN_W, bw - s0.x),
        h: clamp(s0.h + dy, MIN_H, bh - s0.y),
      });
    }
  };

  const end = (e: ReactPointerEvent) => {
    if (drag?.id === e.pointerId) setDrag(null);
  };

  const maximized = mode === 'maximized';
  const collapsed = mode === 'collapsed';
  const style = maximized
    ? { left: GAP, top: GAP, right: GAP, bottom: GAP }
    : rect
      ? { left: rect.x, top: rect.y, width: rect.w, height: collapsed ? HEADER_H : rect.h }
      : {
          right: GAP,
          top: GAP,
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
          <div className="min-h-0 flex-1 overflow-y-auto p-3">{children}</div>
          {maximized ? null : (
            <span
              role="separator"
              aria-label="Kéo để đổi cỡ bảng"
              title="Kéo để đổi cỡ"
              onPointerDown={(e) => begin('resize', e)}
              className="absolute right-1 bottom-1 size-5 cursor-se-resize touch-none rounded-br-[1.25rem] bg-[linear-gradient(135deg,transparent_50%,var(--color-tree)_50%,var(--color-tree)_58%,transparent_58%,transparent_70%,var(--color-tree)_70%,var(--color-tree)_78%,transparent_78%)]"
            />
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
