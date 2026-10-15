import type { CSSProperties, ReactNode } from 'react';

import { useInView } from '@/shared/hooks/useInView';

import styles from './Reveal.module.css';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

interface RevealProps {
  as?: 'div' | 'li' | 'p' | 'span' | 'section';
  /** ms, tính từ lúc phần tử lọt vào màn hình (và gate = true) */
  delay?: number;
  /** px trượt lên */
  y?: number;
  scale?: number;
  /** điều kiện phụ, vd. hero chỉ chạy sau màn hình chờ */
  gate?: boolean;
  className?: string;
  children: ReactNode;
  'aria-hidden'?: boolean;
}

/** Hiện dần + trượt lên một lần khi cuộn tới. */
export function Reveal({
  as = 'div',
  delay = 0,
  y = 16,
  scale = 1,
  gate = true,
  className,
  children,
  ...rest
}: RevealProps) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const Tag = as as 'div'; // cùng kiểu ref cho mọi thẻ khối
  const style: Vars = { '--d': `${delay}ms`, '--y': `${y}px`, '--s': scale };
  return (
    <Tag
      ref={ref}
      className={[styles.reveal, className].filter(Boolean).join(' ')}
      data-shown={(inView && gate) || undefined}
      style={style}
      {...rest}
    >
      {children}
    </Tag>
  );
}

interface LineRevealProps {
  as?: 'h1' | 'h2' | 'h3';
  lines: readonly string[];
  delay?: number;
  stagger?: number;
  gate?: boolean;
  className?: string;
  id?: string;
}

/** Tiêu đề hiện từng dòng, mỗi dòng trượt lên từ sau một mép cắt. */
export function LineReveal({
  as = 'h2',
  lines,
  delay = 0,
  stagger = 0,
  gate = true,
  className,
  id,
}: LineRevealProps) {
  const [ref, inView] = useInView<HTMLHeadingElement>();
  const Tag = as;
  return (
    <Tag ref={ref} id={id} className={className} data-shown={(inView && gate) || undefined}>
      {lines.map((line, i) => (
        <span key={line} className={styles.line}>
          <span className={styles.lineInner} style={{ '--d': `${delay + i * stagger}ms` } as Vars}>
            {line}
          </span>
        </span>
      ))}
    </Tag>
  );
}

interface WordRevealProps {
  parts: readonly { text: string; muted?: boolean }[];
  className?: string;
  mutedClassName?: string;
  stagger?: number;
}

/** Đoạn văn hiện từng chữ (cách nhau `stagger` ms). */
export function WordReveal({ parts, className, mutedClassName, stagger = 35 }: WordRevealProps) {
  const [ref, inView] = useInView<HTMLHeadingElement>();
  let index = 0;
  return (
    <h2 ref={ref} className={className} data-shown={inView || undefined}>
      {parts.map((part) => (
        <span key={part.text} className={part.muted ? mutedClassName : undefined}>
          {part.text
            .split(/\s+/)
            .filter(Boolean)
            .map((word, i) => (
              <span key={i}>
                <span className={styles.word} style={{ '--d': `${index++ * stagger}ms` } as Vars}>
                  {word}
                </span>{' '}
              </span>
            ))}
        </span>
      ))}
    </h2>
  );
}
