import { Toaster as Sonner, type ToasterProps } from 'sonner';

/** Vùng hiện toast (MSG-09 "Đã lưu"…). Gắn một lần ở gốc Portal; nơi khác gọi `toast(...)` từ 'sonner'. */
export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      closeButton
      toastOptions={{
        classNames: {
          toast: 'rounded-lg border border-border bg-background text-foreground shadow-lg text-sm',
          description: 'text-muted-foreground',
        },
      }}
      {...props}
    />
  );
}
