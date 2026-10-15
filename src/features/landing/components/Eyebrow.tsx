import type { ReactNode } from 'react';

import styles from './Eyebrow.module.css';

/** Nhãn nhỏ có chấm tròn đứng trước tiêu đề section. */
export function Eyebrow({
  children,
  tone = 'dark',
  boxed = false,
}: {
  children: ReactNode;
  tone?: 'dark' | 'light';
  boxed?: boolean;
}) {
  return (
    <span className={styles.eyebrow} data-tone={tone} data-boxed={boxed || undefined}>
      <span className={styles.dot} aria-hidden="true" />
      {children}
    </span>
  );
}
