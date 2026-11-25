import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';

export interface View {
  x: number;
  y: number;
  /** Tỉ lệ phóng (1 = 100 %). */
  z: number;
}

export interface Bounds {
  width: number;
  height: number;
}

const MIN_Z = 0.25;
const MAX_Z = 2;
const clampZ = (z: number) => Math.min(MAX_Z, Math.max(MIN_Z, z));

/**
 * Kéo / phóng khung vẽ kiểu canvas của Artifacts:
 * - giữ chuột giữa (hoặc chuột trái trên nền trống) rồi kéo để di chuyển;
 * - Ctrl + lăn chuột (hay chụm hai ngón trên touchpad) để phóng to / thu nhỏ quanh con trỏ;
 * - lăn chuột thường để cuộn, Shift + lăn để cuộn ngang.
 * Sự kiện wheel gắn tay với passive: false, vì React gắn wheel dạng passive nên không chặn được trình duyệt tự phóng trang.
 */
export function useCanvasView(content: Bounds) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 40, y: 40, z: 1 });
  const [panning, setPanning] = useState(false);
  const drag = useRef<{ id: number; startX: number; startY: number; viewX: number; viewY: number } | null>(
    null,
  );

  const zoomAt = useCallback((factor: number, clientX?: number, clientY?: number) => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (clientX ?? rect.left + rect.width / 2) - rect.left;
    const py = (clientY ?? rect.top + rect.height / 2) - rect.top;
    setView((v) => {
      const z = clampZ(v.z * factor);
      // giữ nguyên điểm dưới con trỏ khi đổi tỉ lệ
      return { z, x: px - ((px - v.x) * z) / v.z, y: py - ((py - v.y) * z) / v.z };
    });
  }, []);

  /** Thu cả sơ đồ vào khung. readable = không thu nhỏ quá 60 % (đọc được chữ), phần thừa thì cuộn / kéo để xem. */
  const fitTo = useCallback(
    (readable: boolean) => {
      const el = viewportRef.current;
      if (!el || content.width === 0 || content.height === 0) return;
      const pad = 48;
      const { width, height } = el.getBoundingClientRect();
      let z = clampZ(Math.min(1, (width - pad * 2) / content.width, (height - pad * 2) / content.height));
      if (readable) z = Math.max(z, 0.6);
      setView({
        z,
        x: Math.max(pad, (width - content.width * z) / 2),
        y: Math.max(pad, (height - content.height * z) / 2),
      });
    },
    [content.width, content.height],
  );
  const fit = useCallback(() => fitTo(false), [fitTo]);
  const fitReadable = useCallback(() => fitTo(true), [fitTo]);

  const reset = useCallback(() => zoomAt(1 / view.z), [zoomAt, view.z]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
        return;
      }
      const dx = e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX;
      const dy = e.shiftKey && e.deltaX === 0 ? 0 : e.deltaY;
      setView((v) => ({ ...v, x: v.x - dx, y: v.y - dy }));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const onBackground = (e.target as HTMLElement).closest('[data-canvas-node]') == null;
    const middle = e.button === 1;
    if (!middle && !(e.button === 0 && onBackground)) return;
    // chuột giữa trên Windows bật chế độ tự cuộn của trình duyệt: chặn đi
    e.preventDefault();
    try {
      // giữ sự kiện khi con trỏ ra khỏi khung lúc đang kéo
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // con trỏ đã nhả trước khi kịp bắt: vẫn kéo được trong khung
    }
    drag.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, viewX: view.x, viewY: view.y };
    setPanning(true);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    setView((v) => ({ ...v, x: d.viewX + e.clientX - d.startX, y: d.viewY + e.clientY - d.startY }));
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setPanning(false);
  };

  return {
    viewportRef,
    view,
    panning,
    zoomIn: () => zoomAt(1.2),
    zoomOut: () => zoomAt(1 / 1.2),
    reset,
    fit,
    fitReadable,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      // chặn mở link / tự cuộn khi bấm chuột giữa
      onAuxClick: (e: ReactMouseEvent) => e.preventDefault(),
    },
  };
}
