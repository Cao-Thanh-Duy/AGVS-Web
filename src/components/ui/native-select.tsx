import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import {
  Children,
  isValidElement,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '@/shared/utils/cn';

// Radix không cho mục có value rỗng ("" dành cho bỏ chọn) nên đổi qua một giá trị thay thế.
const EMPTY = '__agvs_empty__';
const toRadix = (v: string) => (v === '' ? EMPTY : v);
const fromRadix = (v: string) => (v === EMPTY ? '' : v);

interface OptionItem {
  kind: 'option';
  value: string;
  label: string;
  disabled: boolean;
}
interface GroupItem {
  kind: 'group';
  label: string;
  options: OptionItem[];
}

function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c) : ''))
    .join('');
}

function parseOption(el: React.ReactElement<ComponentProps<'option'>>): OptionItem {
  const label = textOf(el.props.children);
  return {
    kind: 'option',
    value: el.props.value == null ? label : String(el.props.value),
    label,
    disabled: !!el.props.disabled,
  };
}

/** Đọc các <option> / <optgroup> con (kể cả mảng, Fragment) thành danh sách mục. */
function parseItems(children: ReactNode): (OptionItem | GroupItem)[] {
  const out: (OptionItem | GroupItem)[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === 'option') out.push(parseOption(child as React.ReactElement<ComponentProps<'option'>>));
    else if (child.type === 'optgroup') {
      const g = child as React.ReactElement<ComponentProps<'optgroup'>>;
      out.push({
        kind: 'group',
        label: String(g.props.label ?? ''),
        options: parseItems(g.props.children).filter((o): o is OptionItem => o.kind === 'option'),
      });
    } else {
      const inner = (child.props as { children?: ReactNode }).children;
      if (inner) out.push(...parseItems(inner));
    }
  });
  return out;
}

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

/**
 * Ô chọn có giao diện riêng (Radix Select) nhưng giữ API của <select>: vẫn nhận <option> / <optgroup>,
 * value / defaultValue, onChange(e.target.value) và register của react-hook-form. Một <select> ẩn giữ giá trị
 * thật; chọn trên danh sách thì đặt giá trị cho nó rồi phát sự kiện change để React / form nhận như ô gốc.
 */
export function NativeSelect({
  className,
  children,
  value,
  defaultValue,
  disabled,
  id,
  ref,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  title,
  ...props
}: ComponentProps<'select'>) {
  const nativeRef = useRef<HTMLSelectElement | null>(null);
  const controlled = value !== undefined;
  const [current, setCurrent] = useState(() =>
    controlled ? String(value) : defaultValue != null ? String(defaultValue) : '',
  );

  // Ô không điều khiển (register) có thể bị form đặt giá trị thẳng vào <select> (reset) mà không phát sự kiện.
  // Chạy sau mỗi lần vẽ (có điều kiện nên không lặp): form đặt giá trị qua ref không làm đổi deps nào.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = nativeRef.current;
    if (!controlled && el && el.value !== current) setCurrent(el.value);
  });

  const shown = controlled ? String(value) : current;
  const items = parseItems(children);
  const all = items.flatMap((i) => (i.kind === 'group' ? i.options : [i]));
  const selected = all.find((o) => o.value === shown);

  const onValueChange = useCallback(
    (v: string) => {
      const el = nativeRef.current;
      const next = fromRadix(v);
      if (!el || el.value === next) return;
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
      setter?.call(el, next);
      if (!controlled) setCurrent(next);
      el.dispatchEvent(new Event('change', { bubbles: true }));
    },
    [controlled],
  );

  const renderOption = (o: OptionItem) => (
    <SelectPrimitive.Item
      key={o.value}
      value={toRadix(o.value)}
      disabled={o.disabled}
      // viền focus chung của global.css nằm ngoài layer nên thắng class Tailwind; mục đang trỏ đã có nền sáng
      style={{ outline: 'none' }}
      className={cn(
        'relative flex min-h-9 cursor-pointer select-none items-center gap-2 rounded-xl py-2 pr-9 pl-3 text-sm outline-none',
        'data-[highlighted]:bg-secondary data-[state=checked]:font-medium',
        'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45',
      )}
    >
      <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="absolute right-3 inline-flex items-center text-brand">
        <Check className="size-4" aria-hidden />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );

  return (
    <div className="relative w-full">
      <select
        {...props}
        ref={(el) => {
          nativeRef.current = el;
          setRef(ref, el);
        }}
        value={controlled ? value : undefined}
        defaultValue={controlled ? undefined : defaultValue}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      >
        {children}
      </select>
      <SelectPrimitive.Root value={toRadix(shown)} onValueChange={onValueChange} disabled={disabled}>
        <SelectPrimitive.Trigger
          id={id}
          title={title}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          data-slot="native-select"
          className={cn(
            'relative flex h-10 w-full min-w-0 cursor-pointer items-center rounded-xl border border-input bg-card py-2 pr-9 pl-3 text-left text-sm outline-none transition-colors',
            'hover:border-foreground/25 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30',
            'data-[state=open]:border-ring data-[state=open]:ring-2 data-[state=open]:ring-ring/30',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
            className,
          )}
        >
          <span className="min-w-0 flex-1 truncate">{selected?.label ?? ''}</span>
          <SelectPrimitive.Icon asChild>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground transition-transform [[data-state=open]>&]:rotate-180"
              aria-hidden
            />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            collisionPadding={12}
            className={cn(
              'z-[60] max-h-[min(22rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] max-w-[min(36rem,calc(100vw-1.5rem))]',
              'overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl',
            )}
          >
            <SelectPrimitive.ScrollUpButton className="flex h-6 items-center justify-center text-muted-foreground">
              <ChevronDown className="size-4 rotate-180" aria-hidden />
            </SelectPrimitive.ScrollUpButton>
            <SelectPrimitive.Viewport className="p-1.5">
              {items.map((item, i) =>
                item.kind === 'group' ? (
                  <SelectPrimitive.Group key={`g-${i}-${item.label}`} className="not-first:mt-1.5">
                    <SelectPrimitive.Label className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      {item.label}
                    </SelectPrimitive.Label>
                    {item.options.map(renderOption)}
                  </SelectPrimitive.Group>
                ) : (
                  renderOption(item)
                ),
              )}
            </SelectPrimitive.Viewport>
            <SelectPrimitive.ScrollDownButton className="flex h-6 items-center justify-center text-muted-foreground">
              <ChevronDown className="size-4" aria-hidden />
            </SelectPrimitive.ScrollDownButton>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}
