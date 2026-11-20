import { useEffect, useState } from 'react';

import { useInView } from '@/shared/hooks/useInView';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';

import styles from './Stats.module.css';

const STATS = [
  { value: 2, label: 'loại xe mô phỏng' },
  { value: 19, label: 'kịch bản học quy trình' },
  { value: 10, label: 'bài luyện tập định sẵn' },
  { value: 6, label: 'điều kiện ngày, đêm, mưa, sương' },
] as const;

const DURATION = 1400;

/** Đếm 0 → giá trị trong ~1,4 s khi dải số lọt vào màn hình (một lần). */
function useCount(start: boolean, disabled: boolean) {
  const [t, setT] = useState(disabled ? 1 : 0);
  useEffect(() => {
    if (!start || disabled) return;
    let frame = 0;
    const begin = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - begin) / DURATION);
      setT(1 - (1 - p) ** 3); // chậm dần ở cuối
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [start, disabled]);
  return disabled ? 1 : t;
}

export function Stats() {
  const reducedMotion = usePrefersReducedMotion();
  const [ref, inView] = useInView<HTMLUListElement>();
  const t = useCount(inView, reducedMotion);

  return (
    <section className={styles.section} aria-label="Con số">
      <ul ref={ref} className={`shell ${styles.list}`}>
        {STATS.map((s) => (
          <li key={s.label} className={styles.item}>
            <p className={styles.value}>
              {/* số cuối cho trình đọc màn hình, số đang đếm chỉ để nhìn */}
              <span className="visually-hidden">{s.value}</span>
              <span aria-hidden="true">{Math.round(t * s.value)}</span>
            </p>
            <p className={styles.label}>{s.label}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
