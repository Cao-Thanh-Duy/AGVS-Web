import * as PopoverPrimitive from '@radix-ui/react-popover';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, useState, type ComponentProps, type KeyboardEvent } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/shared/utils/cn';
import { fromIsoDay, isoToText, textToIso, toIsoDay } from '@/shared/utils/dateInput';
import { formatLongDate } from '@/shared/utils/format';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const isoOf = (d: Date) => toIsoDay(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Cùng ngày ở tháng khác; tháng ngắn hơn thì lấy ngày cuối tháng (31/01 → 28/02). */
function addMonths(d: Date, n: number): Date {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
}

interface DateInputProps extends Omit<
  ComponentProps<'input'>,
  'type' | 'value' | 'defaultValue' | 'onChange'
> {
  /** "yyyy-mm-dd", trống = chưa chọn. */
  value: string;
  onValueChange: (value: string) => void;
}

/**
 * Ô ngày dd/mm/yyyy thay <input type="date"> (ô gốc hiện theo ngôn ngữ trình duyệt, vd. mm/dd/yyyy): gõ tay hoặc
 * chọn trên lịch. Chữ gõ dở / ngày không có thật thì rời ô sẽ về giá trị đang có.
 */
export function DateInput({ value, onValueChange, className, disabled, onBlur, ...props }: DateInputProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() => isoToText(value));
  const [seen, setSeen] = useState(value);
  // value đổi từ ngoài (chọn lịch, xoá bộ lọc): chép lại vào ô, trừ khi chính chữ đang gõ đã là ngày đó
  if (seen !== value) {
    setSeen(value);
    if ((textToIso(text) ?? '') !== value || !value) setText(isoToText(value));
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Anchor asChild>
        <div className="relative w-full">
          <Input
            {...props}
            inputMode="numeric"
            autoComplete="off"
            placeholder="dd/mm/yyyy"
            maxLength={10}
            disabled={disabled}
            className={cn('pr-10', className)}
            value={text}
            onChange={(e) => {
              const next = e.target.value;
              setText(next);
              const iso = next.trim() ? textToIso(next) : '';
              if (iso !== null && iso !== value) onValueChange(iso);
            }}
            onBlur={(e) => {
              setText(isoToText(value));
              onBlur?.(e);
            }}
          />
          <PopoverPrimitive.Trigger
            type="button"
            disabled={disabled}
            aria-label="Mở lịch"
            className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CalendarDays className="size-4" aria-hidden />
          </PopoverPrimitive.Trigger>
        </div>
      </PopoverPrimitive.Anchor>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          aria-label="Chọn ngày"
          className="z-[60] w-72 rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-xl"
          // con trỏ vào thẳng ngày đang chọn thay vì nút đầu tiên
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-day][tabindex="0"]')?.focus();
          }}
        >
          <Calendar
            value={value}
            onPick={(iso) => {
              onValueChange(iso);
              setOpen(false);
            }}
          />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

function Calendar({ value, onPick }: { value: string; onPick: (iso: string) => void }) {
  const today = new Date();
  const [cursor, setCursor] = useState(() => fromIsoDay(value) ?? today);
  const gridRef = useRef<HTMLDivElement>(null);

  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  // tuần bắt đầu thứ Hai; luôn 6 hàng để khung không đổi cao khi sang tháng
  const start = addDays(first, -((first.getDay() + 6) % 7));
  const weeks = Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)),
  );

  function onKeyDown(e: KeyboardEvent) {
    const weekday = (cursor.getDay() + 6) % 7;
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      Home: () => addDays(cursor, -weekday),
      End: () => addDays(cursor, 6 - weekday),
      PageUp: () => addMonths(cursor, -1),
      PageDown: () => addMonths(cursor, 1),
    };
    const next = moves[e.key]?.();
    if (!next) return;
    e.preventDefault();
    setCursor(next);
    // ngày mới có thể ở tháng khác, chỉ có trên lưới sau lần vẽ kế tiếp
    requestAnimationFrame(() =>
      gridRef.current?.querySelector<HTMLElement>(`[data-day="${isoOf(next)}"]`)?.focus(),
    );
  }

  const navButton =
    'grid size-8 cursor-pointer place-items-center rounded-full transition-colors hover:bg-secondary';
  const footButton =
    'cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary';

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <button
          type="button"
          className={navButton}
          aria-label="Tháng trước"
          onClick={() => setCursor(addMonths(cursor, -1))}
        >
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <p className="text-sm font-medium" aria-live="polite">
          Tháng {cursor.getMonth() + 1}, {cursor.getFullYear()}
        </p>
        <button
          type="button"
          className={navButton}
          aria-label="Tháng sau"
          onClick={() => setCursor(addMonths(cursor, 1))}
        >
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>

      <div ref={gridRef} role="grid" aria-label="Lịch" onKeyDown={onKeyDown} className="grid gap-0.5">
        <div role="row" className="grid grid-cols-7">
          {WEEKDAYS.map((d) => (
            <span
              key={d}
              role="columnheader"
              className="py-1 text-center text-[11px] font-semibold text-muted-foreground"
            >
              {d}
            </span>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={isoOf(week[0]!)} role="row" className="grid grid-cols-7">
            {week.map((d) => {
              const iso = isoOf(d);
              const selected = iso === value;
              return (
                <div key={iso} role="gridcell" aria-selected={selected} className="grid place-items-center">
                  <button
                    type="button"
                    data-day={iso}
                    tabIndex={iso === isoOf(cursor) ? 0 : -1}
                    aria-label={formatLongDate(d)}
                    aria-current={iso === isoOf(today) ? 'date' : undefined}
                    onClick={() => onPick(iso)}
                    className={cn(
                      'grid size-9 cursor-pointer place-items-center rounded-full text-sm tabular-nums transition-colors',
                      selected ? 'bg-primary font-medium text-primary-foreground' : 'hover:bg-secondary',
                      !selected && d.getMonth() !== cursor.getMonth() && 'text-muted-foreground opacity-60',
                      !selected && iso === isoOf(today) && 'font-semibold text-brand',
                    )}
                  >
                    {d.getDate()}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex justify-between border-t border-border pt-2">
        <button type="button" className={footButton} disabled={!value} onClick={() => onPick('')}>
          Xoá ngày
        </button>
        <button type="button" className={footButton} onClick={() => onPick(isoOf(today))}>
          Hôm nay
        </button>
      </div>
    </div>
  );
}
