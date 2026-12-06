import { LoaderCircle } from 'lucide-react';

export function FullPageSpinner() {
  return (
    <div className="flex min-h-dvh items-center justify-center text-muted-foreground" role="status">
      <LoaderCircle className="size-6 animate-spin" aria-hidden />
      <span className="sr-only">Đang tải…</span>
    </div>
  );
}
