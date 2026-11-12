import { useState } from 'react';

import { Input } from '@/components/ui/input';

interface NumberFieldProps {
  id?: string;
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  'aria-label'?: string;
  className?: string;
  placeholder?: string;
}

/** Ô nhập số cho form lồng nhau: giữ chuỗi người dùng gõ ("0,8", "5.") và chỉ báo số hợp lệ ra ngoài. */
export function NumberField({ value, onChange, ...rest }: NumberFieldProps) {
  const [text, setText] = useState(value == null ? '' : String(value).replace('.', ','));
  return (
    <Input
      {...rest}
      inputMode="decimal"
      value={text}
      onChange={(e) => {
        const next = e.target.value;
        setText(next);
        const parsed = Number(next.replace(',', '.'));
        onChange(next.trim() === '' || !Number.isFinite(parsed) ? null : parsed);
      }}
    />
  );
}
