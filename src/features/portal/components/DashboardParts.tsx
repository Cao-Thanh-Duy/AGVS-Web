import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { cn } from '@/shared/utils/cn';

/** Khung thẻ của các trang Tổng quan (W-02). */
export const dashboardCard = 'rounded-3xl border border-border bg-card p-5';

/** Ô số liệu lớn; ink = thẻ mực nổi bật. */
export function Stat({
  label,
  value,
  sub,
  mono,
  ink,
  className,
}: {
  label: string;
  value: number | string | null | undefined;
  sub?: string;
  mono?: boolean;
  ink?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'grid content-start gap-1.5 rounded-3xl p-5',
        ink ? 'bg-primary text-primary-foreground' : 'border border-border bg-card',
        className,
      )}
    >
      <dt className={cn('text-[0.8125rem]', ink ? 'text-on-ink-muted' : 'text-muted-foreground')}>{label}</dt>
      <dd className={cn('text-3xl font-bold', mono && 'font-mono text-[1.75rem]')}>{value ?? '—'}</dd>
      {sub ? <dd className={cn('text-xs', ink ? 'text-on-ink-muted' : 'text-fg-2')}>{sub}</dd> : null}
    </div>
  );
}

/** Tiêu đề thẻ kèm lối tắt sang màn chi tiết. */
export function CardTitle({
  id,
  children,
  to,
  link,
}: {
  id: string;
  children: ReactNode;
  to?: string;
  link?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <h2 id={id} className="flex-1 text-lg font-semibold">
        {children}
      </h2>
      {to && link ? (
        <Link
          to={to}
          className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-muted-foreground hover:text-foreground"
        >
          {link} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}
