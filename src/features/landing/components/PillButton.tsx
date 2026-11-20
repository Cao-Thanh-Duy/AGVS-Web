import type { ReactNode } from 'react';

import { ArrowDown, ArrowRight, ArrowUpRight } from './Icons';
import styles from './PillButton.module.css';

type Arrow = 'right' | 'up-right' | 'down';

interface PillButtonProps {
  /** accent = hành động chính (vàng, mỗi màn một nút) · light = nút trắng · ghost = viền mảnh */
  variant?: 'accent' | 'light' | 'ghost';
  arrow?: Arrow;
  href?: string;
  download?: string;
  onClick?: () => void;
  className?: string;
  children: ReactNode;
}

const ICONS = { right: ArrowRight, 'up-right': ArrowUpRight, down: ArrowDown } as const;

/** Nút bo tròn: có href → thẻ <a>, không có → <button>. */
export function PillButton({
  variant = 'accent',
  arrow,
  href,
  download,
  onClick,
  className,
  children,
}: PillButtonProps) {
  const Icon = arrow ? ICONS[arrow] : null;
  const content = (
    <>
      <span>{children}</span>
      {Icon && (
        <span className={styles.badge}>
          <Icon className={styles.icon} data-dir={arrow} />
        </span>
      )}
    </>
  );
  const props = {
    className: [styles.pill, className].filter(Boolean).join(' '),
    'data-variant': variant,
    'data-arrow': arrow ? '' : undefined,
    onClick,
  };
  return href ? (
    <a href={href} download={download} {...props}>
      {content}
    </a>
  ) : (
    <button type="button" {...props}>
      {content}
    </button>
  );
}
