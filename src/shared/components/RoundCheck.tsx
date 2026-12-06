import type { ComponentProps } from 'react';

import { cn } from '@/shared/utils/cn';

/**
 * Ô tích tròn (Portal v2): vẫn là <input type="checkbox"> gốc nên bàn phím, nhãn và trình đọc màn hình chạy sẵn;
 * chỉ thay hình: vòng tròn, tích thì thành viên mực có dấu tích trắng.
 */
export function RoundCheck({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  return (
    <span className={cn('relative inline-grid size-5 flex-none place-items-center', className)}>
      <input
        type="checkbox"
        className="peer m-0 block size-5 cursor-pointer appearance-none rounded-full border-[1.5px] border-tree bg-card transition-colors outline-none checked:border-primary checked:bg-primary hover:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 checked:disabled:opacity-80"
        {...props}
      />
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="pointer-events-none absolute inset-0 m-auto size-3 scale-50 fill-none stroke-primary-foreground stroke-[3.2] opacity-0 transition-[opacity,transform] duration-200 [stroke-linecap:round] [stroke-linejoin:round] peer-checked:scale-100 peer-checked:opacity-100"
      >
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}
