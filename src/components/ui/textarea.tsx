import type { ComponentProps } from 'react';

import { cn } from '@/shared/utils/cn';

/** Tự giãn theo chữ (field-sizing, Hoàng 19/12), tối thiểu 5rem, quá 24rem thì cuộn. Trình duyệt chưa hỗ trợ thì giữ số dòng `rows`. */
export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex min-h-20 max-h-96 w-full field-sizing-content overflow-y-auto min-w-0 rounded-2xl border border-input bg-card px-3 py-2 text-sm outline-none transition-colors',
        'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
        className,
      )}
      {...props}
    />
  );
}
