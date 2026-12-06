import { cn } from '@/shared/utils/cn';

export interface FilterPillOption<T extends string> {
  value: T;
  label: string;
}

interface FilterPillsProps<T extends string> {
  /** Nhãn cho trình đọc màn hình (nhóm nút không có tiêu đề hiện ra). */
  label: string;
  options: readonly FilterPillOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** Bộ lọc dạng viên trong rãnh xám (Portal v2): chọn một, mục đang chọn là viên mực. Dùng cho 2 – 7 lựa chọn ngắn. */
export function FilterPills<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: FilterPillsProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'flex max-w-full flex-wrap items-center gap-0.5 rounded-3xl bg-muted p-1 sm:w-fit',
        className,
      )}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-9 cursor-pointer rounded-full px-4 text-[0.8125rem] font-semibold whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
            o.value === value
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
