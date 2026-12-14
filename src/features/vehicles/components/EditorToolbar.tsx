import type { LucideIcon } from 'lucide-react';
import { Fragment, type ComponentProps, type ReactNode } from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/shared/utils/cn';

export interface Tool {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Phím tắt, dạng của `useShortcuts`. */
  keys?: string;
  pressed?: boolean;
  disabled?: boolean;
  /** Nút mở danh sách thay vì chạy ngay; `run` mở danh sách (phím tắt dùng). */
  menu?: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    items: { id: string; label: string; icon: LucideIcon; disabled?: boolean; run: () => void }[];
  };
  /** Chữ ngắn dưới icon; không có thì chỉ hiện icon (nút quen thuộc: hoàn tác, góc nhìn). */
  short?: string;
  run: () => void;
}

const keyLabel = (keys: string) => keys.replace('Space', 'Phím cách');

/** Thanh công cụ của màn soạn. Hẹp thì nút còn icon, rê chuột hiện tên và phím tắt. */
export function EditorToolbar({
  start,
  groups,
  end,
}: {
  start?: ReactNode;
  groups: readonly (readonly Tool[])[];
  end?: ReactNode;
}) {
  return (
    <div
      role="toolbar"
      aria-label="Công cụ"
      className="@container flex min-h-13 shrink-0 items-center gap-2 overflow-x-auto rounded-2xl border border-border bg-card px-2 py-1 [scrollbar-width:thin]"
    >
      {start}
      {groups.map((tools, i) =>
        tools.length === 0 ? null : (
          <Fragment key={i}>
            <span className="h-6 w-px shrink-0 bg-border" aria-hidden />
            <div className="flex shrink-0 items-center gap-0.5">
              {tools.map((t) => (
                <ToolItem key={t.id} tool={t} />
              ))}
            </div>
          </Fragment>
        ),
      )}
      {end ? <div className="ml-auto flex shrink-0 items-center gap-1">{end}</div> : null}
    </div>
  );
}

function ToolItem({ tool }: { tool: Tool }) {
  const { menu } = tool;
  if (!menu) return <ToolButton tool={tool} />;
  return (
    <DropdownMenu open={menu.open} onOpenChange={menu.onOpenChange}>
      <DropdownMenuTrigger asChild>
        <ToolButton tool={{ ...tool, run: () => undefined }} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {menu.items.map(({ id, label, icon: Icon, disabled, run }) => (
          <DropdownMenuItem key={id} disabled={disabled} onSelect={run}>
            <Icon aria-hidden /> {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ToolButton({ tool, ...trigger }: { tool: Tool } & Omit<ComponentProps<'button'>, 'onClick'>) {
  const { label, short, keys, icon: Icon, pressed, disabled, run } = tool;
  return (
    <button
      {...trigger}
      type="button"
      title={keys ? `${label} (${keyLabel(keys)})` : label}
      aria-label={label}
      aria-pressed={pressed}
      aria-keyshortcuts={keys}
      disabled={disabled}
      onClick={(e) => {
        // Bấm chuột xong trả tiêu điểm cho trang, không thì phím cách bấm lại nút này thay vì chạy thử
        if (e.detail > 0) e.currentTarget.blur();
        run();
      }}
      className={cn(
        'flex h-11 min-w-9 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[0.6875rem] leading-none font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40',
        pressed ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {short ? <span className="@max-[48rem]:hidden">{short}</span> : null}
    </button>
  );
}
