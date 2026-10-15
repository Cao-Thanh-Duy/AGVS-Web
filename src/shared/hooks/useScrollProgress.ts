import { useEffect, useRef } from 'react';

/**
 * Ghi tiến độ cuộn (0→1) của một khối cao hơn màn hình vào CSS var `--p` trên chính element đó.
 * Ghi thẳng vào style thay vì setState để không re-render React mỗi frame.
 */
export function useScrollProgress<T extends HTMLElement>(disabled = false) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (disabled) {
      el.style.setProperty('--p', '1');
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const travel = rect.height - window.innerHeight; // quãng sticky
      const p = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 1;
      el.style.setProperty('--p', p.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [disabled]);

  return ref;
}
