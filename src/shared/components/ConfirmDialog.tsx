import { LoaderCircle } from 'lucide-react';
import { useState, type MouseEvent } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Thao tác xoá / vô hiệu / thu hồi: nút đỏ. */
  destructive?: boolean;
  /** Trả Promise thì hộp thoại giữ nguyên, khoá nút tới khi xong; lỗi → vẫn mở để người dùng thử lại. */
  onConfirm: () => void | Promise<void>;
}

/** Hộp xác nhận trước thao tác không hoàn tác được (xoá, vô hiệu hoá, thu hồi, publish…). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Huỷ',
  destructive = false,
  onConfirm,
}: ConfirmDialogProps) {
  const [pending, setPending] = useState(false);

  async function handleConfirm(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault(); // AlertDialog tự đóng khi bấm Action — đóng thủ công sau khi thao tác xong
    setPending(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch {
      // Lỗi do nơi gọi hiển thị (toast / thông báo); giữ hộp thoại để thử lại
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? 'destructive' : 'default'}
            disabled={pending}
            onClick={handleConfirm}
          >
            {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
