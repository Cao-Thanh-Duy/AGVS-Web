import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  /** Nằm ngay cạnh tiêu đề (vd. nhóm tab chuyển loại nội dung của trang). */
  titleAddon?: ReactNode;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, titleAddon, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-1">
        {titleAddon ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {titleAddon}
          </div>
        ) : (
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        )}
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
