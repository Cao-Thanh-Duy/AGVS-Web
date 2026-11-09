import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Mã màn hình SRS (W-xx), hiện nhỏ phía trên tiêu đề. */
  screen?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, screen, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-1">
        {screen ? <p className="font-mono text-xs text-muted-foreground">{screen}</p> : null}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
