import { cn } from '@/shared/utils/cn';

/** Tab ở đầu cột trái của màn soạn (Bộ phận, Mảnh chưa gán). */
export function SideTab({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'h-8 min-w-0 flex-1 cursor-pointer truncate rounded-xl px-2 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active ? 'bg-muted' : 'text-muted-foreground hover:bg-muted/60',
      )}
    >
      {label} <span className="font-mono font-normal text-muted-foreground">{count}</span>
    </button>
  );
}
