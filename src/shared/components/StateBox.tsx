import type { ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';

/** Khung trạng thái đang tải / rỗng / lỗi cho một vùng nội dung Portal (bảng thì dùng DataTable). */
export function StateBox({ children, tone }: { children: ReactNode; tone?: 'error' }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex flex-wrap items-center justify-center gap-3 rounded-lg border border-dashed border-border px-4 py-12 text-center text-sm',
        tone === 'error' ? 'text-destructive' : 'text-muted-foreground',
      )}
    >
      {children}
    </div>
  );
}
