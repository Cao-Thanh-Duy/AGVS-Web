import type { ReactNode } from 'react';

import styles from './Signs.module.css';

/**
 * Biển báo kiểu sân bay — "chữ ký" thị giác của AGVS.
 * LocationSign: nền đen, chữ & viền vàng (biển "bạn đang ở đâu").
 * DirectionSign: nền vàng, chữ đen + mũi tên (biển chỉ hướng).
 * Chỉ dùng khi biển thật sự mang nghĩa vị trí/hướng đi, không dùng làm nhãn trang trí.
 */
export function LocationSign({ children, size = 'md' }: { children: ReactNode; size?: 'sm' | 'md' }) {
  return (
    <span className={styles.location} data-size={size}>
      {children}
    </span>
  );
}

/** Góc mũi tên theo độ: 0 = lên, -45 = chéo trái, 90 = phải… */
export function SignArrow({ angle }: { angle: number }) {
  return (
    <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true" style={{ rotate: `${angle}deg` }}>
      <path d="M12 3 L20 12 H14.5 V21 H9.5 V12 H4 Z" fill="currentColor" />
    </svg>
  );
}
