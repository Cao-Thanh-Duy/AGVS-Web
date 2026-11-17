import { useState } from 'react';

import { LauncherLogo } from '@/shared/components/BrandLogos';

import styles from './HeroCard.module.css';
import { ArrowRight } from './Icons';

// 3 bước bắt đầu — trình tự thật nên đánh số
const STEPS = [
  { caption: 'Bước 1 · Tải về', title: 'Cài Launcher trên máy Windows.' },
  { caption: 'Bước 2 · Đăng nhập', title: 'Dùng tài khoản Instructor cấp.' },
  { caption: 'Bước 3 · Vào tập', title: 'Chọn chế độ, chọn xe, bắt đầu lái.' },
] as const;

/** Thẻ nhỏ ở hero, lật qua 3 bước bắt đầu. Bấm thẻ hoặc nút mũi tên để chuyển. */
export function HeroCard() {
  const [state, setState] = useState({ index: 0, dir: 1 });
  const step = STEPS[state.index] ?? STEPS[0];
  const go = (delta: number) =>
    setState((s) => ({ index: (s.index + delta + STEPS.length) % STEPS.length, dir: delta }));

  return (
    <div className={styles.card}>
      <div className={styles.row}>
        <button type="button" className={styles.tile} onClick={() => go(1)} aria-label="Bước tiếp theo">
          <LauncherLogo className={styles.launcher} />
        </button>
        <div className={styles.panel}>
          <div className={styles.slot} aria-live="polite">
            <div key={state.index} className={styles.item} data-dir={state.dir > 0 ? 'next' : 'prev'}>
              <p className={styles.caption}>{step.caption}</p>
              <p className={styles.title}>{step.title}</p>
            </div>
          </div>
          <div className={styles.controls}>
            <span className={styles.dots} aria-hidden="true">
              {STEPS.map((s, i) => (
                <span key={s.caption} className={styles.dot} data-active={i === state.index || undefined} />
              ))}
            </span>
            <span className={styles.buttons}>
              <button type="button" className={styles.btn} onClick={() => go(-1)} aria-label="Bước trước">
                <ArrowRight style={{ rotate: '180deg' }} />
              </button>
              <button type="button" className={styles.btn} onClick={() => go(1)} aria-label="Bước tiếp theo">
                <ArrowRight />
              </button>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
