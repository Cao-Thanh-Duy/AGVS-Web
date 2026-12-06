import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDateTime } from '@/shared/utils/format';

import type { TemporaryPassword, User } from '../types';

interface TemporaryPasswordDialogProps {
  /** null = đóng. Mật khẩu chỉ nằm trong state của trang, đóng hộp là mất (AR-13: hiện một lần). */
  result: { user: User; password: TemporaryPassword } | null;
  onClose: () => void;
}

export function TemporaryPasswordDialog({ result, onClose }: TemporaryPasswordDialogProps) {
  const [copied, setCopied] = useState(false);

  function close() {
    setCopied(false);
    onClose();
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.password.temporaryPassword);
      setCopied(true);
    } catch {
      // trình duyệt chặn clipboard (http, không quyền): người dùng tự chọn chữ để chép
    }
  }

  return (
    <Dialog open={result !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Mật khẩu tạm</DialogTitle>
          <DialogDescription>
            Mật khẩu chỉ hiện một lần. Gửi cho {result?.user.fullName} qua kênh riêng; người này phải đổi mật
            khẩu khi đăng nhập.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2">
          <code className="flex-1 font-mono text-lg break-all select-all" data-testid="temporary-password">
            {result?.password.temporaryPassword}
          </code>
          <Button type="button" variant="outline" size="sm" onClick={() => void copy()}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? 'Đã chép' : 'Chép'}
          </Button>
        </div>
        {result ? (
          <p className="text-sm text-muted-foreground">
            Hết hạn lúc <span className="font-mono">{formatDateTime(result.password.expiresAt)}</span>.
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" onClick={close}>
            Đã lưu mật khẩu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
