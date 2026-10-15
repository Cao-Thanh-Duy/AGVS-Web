import { useEffect, useRef, useState } from 'react';

import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

import { Eyebrow } from './Eyebrow';
import { LineReveal, Reveal } from './Reveal';
import styles from './Stats.module.css';

const STATS = [
  { value: 2, label: 'Loại xe mô phỏng' },
  { value: 12, label: 'Kịch bản luyện tập' },
  { value: 6, label: 'Điều kiện môi trường' },
  { value: 6, label: 'Chế độ luyện tập' },
] as const;

/**
 * Tiến độ 0→1 theo cuộn: 0 khi mép trên phần tử chạm đáy màn hình, 1 khi tâm phần tử tới giữa màn hình.
 * Chỉ setState khi giá trị làm tròn đổi → ít re-render.
 */
function useCountProgress<T extends HTMLElement>(disabled: boolean) {
  const ref = useRef<T>(null);
  const [progress, setProgress] = useState(disabled ? 1 : 0);

  useEffect(() => {
    const el = ref.current;
    if (!el || disabled) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh - rect.top) / (vh / 2 + rect.height / 2);
      setProgress(Math.round(Math.min(1, Math.max(0, p)) * 100) / 100);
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

  return [ref, disabled ? 1 : progress] as const;
}

export function Stats() {
  const reducedMotion = usePrefersReducedMotion();
  const [gridRef, progress] = useCountProgress<HTMLUListElement>(reducedMotion);

  return (
    <section className={styles.section} aria-labelledby="so-lieu-title">
      <div className="shell">
        <Reveal y={40} scale={0.99} className={styles.panel}>
          <Eyebrow tone="light">Con số</Eyebrow>
          <LineReveal
            id="so-lieu-title"
            className={styles.heading}
            delay={120}
            lines={['Đủ tình huống để tập', 'đến khi thạo tay.']}
            stagger={100}
          />
          <ul ref={gridRef} className={styles.grid}>
            {STATS.map((s, i) => (
              <Reveal key={s.label} as="li" delay={i * 90} y={20}>
                {/* Số cuối cùng cho trình đọc màn hình, số đang đếm chỉ để nhìn */}
                <p className={styles.value}>
                  <span aria-hidden="true">{Math.round(progress * s.value)}</span>
                  <span className="visually-hidden">{s.value}</span>
                </p>
                <p className={styles.label}>{s.label}</p>
              </Reveal>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
