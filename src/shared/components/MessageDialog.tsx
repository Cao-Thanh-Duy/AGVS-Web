import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface MessageDialogProps {
  /** null = đóng. */
  message: { title: string; description: string } | null;
  onClose: () => void;
}

/** Hộp thoại báo một quy tắc chặn thao tác (MSG-27, MSG-66…): chỉ có nút Đã hiểu. */
export function MessageDialog({ message, onClose }: MessageDialogProps) {
  return (
    <AlertDialog open={message !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{message?.title}</AlertDialogTitle>
          <AlertDialogDescription>{message?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={onClose}>Đã hiểu</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
