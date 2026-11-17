import { useEffect, useState } from 'react';

import { SimulationLogo } from '@/shared/components/BrandLogos';

import { lockScroll, unlockScroll } from '../hooks/smoothScroll';
import styles from './PageLoader.module.css';

const FILL_MS = 1300;
const EXIT_MS = 800;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Màn hình chờ: đếm 000 → 100 rồi trượt lên. onDone gọi khi đã trượt xong. */
export function PageLoader({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const leaving = progress >= 100;

  useEffect(() => {
    lockScroll('loader');
    return () => unlockScroll('loader');
  }, []);

  // Trượt lên mất ~0.8s (PageLoader.module.css) rồi mới báo xong
  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(onDone, EXIT_MS);
    return () => window.clearTimeout(id);
  }, [leaving, onDone]);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / FILL_MS);
      setProgress(Math.round(easeInOutCubic(t) * 100));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      className={styles.loader}
      data-leaving={leaving || undefined}
      role="status"
      aria-label="Đang tải trang"
    >
      <div className={styles.center}>
        <p className={styles.brand}>
          <SimulationLogo className={styles.mark} />
          AGVS
        </p>
        <p className={styles.tagline}>Tập trước khi ra sân đỗ thật.</p>
      </div>
      <div className={styles.progress} aria-hidden="true">
        <div className={styles.track}>
          <div className={styles.fill} style={{ width: `${progress}%` }} />
        </div>
        <div className={styles.row}>
          <span>Đang tải</span>
          <span className={styles.count}>{String(progress).padStart(3, '0')}</span>
        </div>
      </div>
    </div>
  );
}
