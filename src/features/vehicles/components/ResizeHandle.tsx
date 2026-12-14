import type { KeyboardEvent, PointerEvent } from 'react';

import { cn } from '@/shared/utils/cn';

import type { PanelSize } from '../hooks/usePanelSize';

interface ResizeHandleProps {
  panel: PanelSize;
  label: string;
  /** Cột nằm phía nào của thanh: kéo về hướng ngược lại thì cột rộng ra. */
  side: 'left' | 'right' | 'bottom';
}

/** Khe giữa hai vùng, kéo để đổi cỡ; mũi tên cũng được. */
export function ResizeHandle({ panel, label, side }: ResizeHandleProps) {
  const vertical = side === 'bottom';
  const sign = side === 'left' ? 1 : -1;

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    const bar = e.currentTarget;
    const start = vertical ? e.clientY : e.clientX;
    const from = panel.size;
    bar.setPointerCapture(e.pointerId);
    const move = (m: globalThis.PointerEvent) =>
      panel.resize(from + sign * ((vertical ? m.clientY : m.clientX) - start));
    const stop = () => {
      bar.removeEventListener('pointermove', move);
      bar.removeEventListener('pointerup', stop);
      bar.removeEventListener('pointercancel', stop);
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', stop);
    bar.addEventListener('pointercancel', stop);
  }

  function onKeyDown(e: KeyboardEvent) {
    const [less, more] = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
    if (e.key !== less && e.key !== more) return;
    e.preventDefault();
    panel.resize(panel.size + sign * (e.key === more ? 16 : -16));
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={vertical ? 'horizontal' : 'vertical'}
      aria-valuenow={panel.size}
      aria-valuemin={panel.min}
      aria-valuemax={panel.max}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className={cn(
        'group hidden shrink-0 touch-none place-items-center outline-none lg:grid',
        vertical ? 'h-2 cursor-row-resize' : 'w-2 cursor-col-resize',
      )}
    >
      <span
        className={cn(
          'rounded-full group-hover:bg-brand group-focus-visible:bg-brand',
          vertical ? 'h-0.5 w-16' : 'h-16 w-0.5',
        )}
      />
    </div>
  );
}
