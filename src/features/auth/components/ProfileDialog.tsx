import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, CircleCheck, LoaderCircle, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { FormField } from '@/shared/components/FormField';

import { useAuth, useCurrentUser } from '../hooks/useAuth';
import { ROLE_LABELS } from '../types';
import { describeChangePasswordError, MSG_20, MSG_24 } from '../utils/authErrors';

// BR-05 giống Backend (AccountRules.Br05Password): ≥ 8 ký tự, có chữ cái và chữ số
const schema = z
  .object({
    currentPassword: z.string().min(1, 'Nhập mật khẩu hiện tại.'),
    newPassword: z
      .string()
      .min(8, MSG_24)
      .max(128, 'Mật khẩu dài tối đa 128 ký tự.')
      .regex(/[A-Za-z]/, MSG_24)
      .regex(/[0-9]/, MSG_24),
    confirmPassword: z.string().min(1, 'Nhập lại mật khẩu mới.'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp.',
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
  });
type PasswordForm = z.infer<typeof schema>;

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * P-13 Hồ sơ (SRS 3.2.3): thông tin tài khoản (chỉ xem) + đổi mật khẩu.
 * Tài khoản có mustChangePassword (BR-05): hộp thoại luôn mở, không đóng được, hiện MSG-20 — chặn mọi màn khác
 * cho tới khi đổi xong; vẫn cho đăng xuất để không bị kẹt.
 */
export function ProfileDialog({ open, onOpenChange }: ProfileDialogProps) {
  const user = useCurrentUser();
  const { changePassword, logout } = useAuth();
  const forced = user.mustChangePassword;
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PasswordForm>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  function handleOpenChange(next: boolean) {
    if (forced && !next) return;
    if (!next) {
      reset();
      setFormError(null);
      setSaved(false);
    }
    onOpenChange(next);
  }

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setFormError(null);
    setSaved(false);
    try {
      // Đang bị bắt đổi mật khẩu: giữ hộp thoại mở để thấy MSG-09 (cờ forced sắp tắt sau khi đổi xong)
      if (forced) onOpenChange(true);
      await changePassword({ currentPassword, newPassword });
      reset();
      setSaved(true); // MSG-09
    } catch (error) {
      const view = describeChangePasswordError(error);
      setFormError(view.message);
      for (const [field, message] of Object.entries(view.fields)) {
        if (field === 'currentPassword' || field === 'newPassword') setError(field, { message });
      }
    }
  });

  return (
    <Dialog open={open || forced} onOpenChange={handleOpenChange}>
      <DialogContent
        hideClose={forced}
        onEscapeKeyDown={(e) => forced && e.preventDefault()}
        onPointerDownOutside={(e) => forced && e.preventDefault()}
        onInteractOutside={(e) => forced && e.preventDefault()}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
      >
        <DialogHeader>
          <p className="font-mono text-xs text-muted-foreground">P-13</p>
          <DialogTitle>Hồ sơ</DialogTitle>
          <DialogDescription>
            Tên, tên đăng nhập và vai trò do quản trị viên quản lý. Bạn chỉ đổi được mật khẩu.
          </DialogDescription>
        </DialogHeader>

        {forced ? (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-brand/30 bg-brand/8 p-3 text-sm text-foreground"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <span>{MSG_20}</span>
          </div>
        ) : null}

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-md bg-secondary p-4 text-sm">
          <dt className="text-muted-foreground">Họ tên</dt>
          <dd className="font-medium">{user.fullName}</dd>
          <dt className="text-muted-foreground">Tên đăng nhập</dt>
          <dd className="font-mono">{user.username}</dd>
          <dt className="text-muted-foreground">Email</dt>
          <dd className="break-all">{user.email ?? '—'}</dd>
          <dt className="text-muted-foreground">Vai trò</dt>
          <dd>
            <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
          </dd>
        </dl>

        <form className="grid gap-4" onSubmit={onSubmit} noValidate>
          <h3 className="text-sm font-semibold">Đổi mật khẩu</h3>
          {formError ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {formError}
            </p>
          ) : null}
          {saved ? (
            <p role="status" className="flex items-center gap-2 text-sm font-medium text-success">
              <CircleCheck className="size-4" aria-hidden /> Đã đổi mật khẩu. Các phiên đăng nhập khác đã bị
              đăng xuất.
            </p>
          ) : null}
          <FormField id="currentPassword" label="Mật khẩu hiện tại" error={errors.currentPassword?.message}>
            <Input type="password" autoComplete="current-password" {...register('currentPassword')} />
          </FormField>
          <FormField
            id="newPassword"
            label="Mật khẩu mới"
            hint="Ít nhất 8 ký tự, gồm chữ cái và chữ số."
            error={errors.newPassword?.message}
          >
            <Input type="password" autoComplete="new-password" {...register('newPassword')} />
          </FormField>
          <FormField
            id="confirmPassword"
            label="Nhập lại mật khẩu mới"
            error={errors.confirmPassword?.message}
          >
            <Input type="password" autoComplete="new-password" {...register('confirmPassword')} />
          </FormField>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {forced ? (
              <Button variant="ghost" onClick={() => void logout()}>
                <LogOut aria-hidden /> Đăng xuất
              </Button>
            ) : (
              <Button variant="outline" onClick={() => handleOpenChange(false)}>
                Đóng
              </Button>
            )}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
              Lưu mật khẩu
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
