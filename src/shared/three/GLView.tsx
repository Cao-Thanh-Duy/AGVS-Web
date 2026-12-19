import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from 'react';

import { ensureRoot } from './sharedRoot';
import { setSlot } from './slotStore';

interface GLViewProps {
  /** Cảnh three.js (camera `makeDefault`, đèn, model…), vẽ bằng bộ vẽ dùng chung. */
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** false = ngừng vẽ cho nhẹ máy, cảnh vẫn giữ. */
  visible?: boolean;
  onError?: () => void;
  ref?: Ref<HTMLCanvasElement>;
}

/** Một khung 3D trên trang: canvas 2D thường, nhận ảnh từ bộ vẽ WebGL dùng chung (shared/three/sharedRoot). */
export function GLView({ children, className, style, visible = true, onError, ref }: GLViewProps) {
  const id = useId();
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);

  // Cảnh nằm ở cây React của bộ vẽ chung: mỗi lần khung render lại thì gửi bản mới sang
  useLayoutEffect(() => {
    if (!canvas) return;
    setSlot(id, { canvas, children, visible, onError });
    ensureRoot();
  });
  useEffect(() => () => setSlot(id, null), [id]);
  const attach = useCallback(
    (element: HTMLCanvasElement | null) => {
      setCanvas(element);
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );

  return (
    <canvas
      ref={attach}
      className={className}
      style={{ display: 'block', width: '100%', height: '100%', ...style }}
    />
  );
}
