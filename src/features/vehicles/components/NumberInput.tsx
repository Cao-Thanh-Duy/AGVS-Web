import { useState, type ComponentProps } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/shared/utils/cn';

const show = (v: number | null | undefined) => (v == null ? '' : String(v).replace('.', ','));
const read = (text: string) => {
  const t = text.trim().replace(',', '.');
  return t === '' ? null : Number(t);
};

interface NumberInputProps extends Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> {
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  unit?: string | null;
}

/** Ô số nhận dấu phẩy hoặc dấu chấm. Gõ dở ("-", "1,") chưa tính là số thì chưa báo ra ngoài; rời ô thì về số đang có. */
export function NumberInput({ value, onChange, unit, className, ...props }: NumberInputProps) {
  const [text, setText] = useState<string | null>(null);
  return (
    <span className="relative block">
      <Input
        {...props}
        inputMode="text" // bàn phím số của điện thoại không có dấu trừ
        autoComplete="off"
        className={cn(unit && 'pr-16', className)}
        value={text ?? show(value)}
        onChange={(e) => {
          setText(e.target.value);
          const next = read(e.target.value);
          if (next === null || Number.isFinite(next)) onChange(next);
        }}
        onBlur={() => setText(null)}
      />
      {unit ? (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
          {unit}
        </span>
      ) : null}
    </span>
  );
}
