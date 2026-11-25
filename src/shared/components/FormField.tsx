import { Slot } from '@radix-ui/react-slot';
import type { ReactElement } from 'react';

import { Label } from '@/components/ui/label';
import { cn } from '@/shared/utils/cn';

interface FormFieldProps {
  id: string;
  label: string;
  /** Thông báo lỗi của field (react-hook-form `errors.x?.message` hoặc `details[]` của VALIDATION_FAILED). */
  error?: string;
  hint?: string;
  className?: string;
  /** Một control duy nhất (Input, select…): FormField gắn id, aria-invalid, aria-describedby vào nó. */
  children: ReactElement;
}

/** Nhãn + control + gợi ý / lỗi, đã nối aria cho trình đọc màn hình. Dùng cho mọi form Portal. */
export function FormField({ id, label, error, hint, className, children }: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    // content-start: ô cạnh ô có gợi ý / lỗi bị kéo cao theo hàng thì nhãn + control vẫn sát trên, không giãn lệch nhau
    <div className={cn('grid content-start gap-2', className)}>
      <Label htmlFor={id}>{label}</Label>
      <Slot id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy}>
        {children}
      </Slot>
      {hint && !error ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
