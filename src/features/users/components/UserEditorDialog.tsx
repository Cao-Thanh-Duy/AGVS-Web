import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, PencilLine, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm, useWatch, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { ROLE_LABELS } from '@/features/auth';
import { FormField } from '@/shared/components/FormField';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';

import { useCreateUser, useUpdateUser, useUsernameSuggestion } from '../api/usersApi';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  PASSWORD_MESSAGE,
  ASSIGNABLE_ROLES,
  STATUS_LABELS,
  USERNAME_PATTERN,
  USERNAME_RULE,
  type AccountStatus,
  type User,
} from '../types';
import { generatePassword } from '../utils/files';
import { lastAdminMessage } from '../utils/messages';

const required = (label: string) => z.string().trim().min(1, `Ô ${label} là bắt buộc.`); // MSG-06

const baseSchema = z.object({
  fullName: required('Họ tên')
    .min(2, 'Họ tên dài 2–100 ký tự.') // MSG-07
    .max(100, 'Họ tên dài 2–100 ký tự.'),
  email: required('Email').pipe(z.email('Email không đúng định dạng.')),
});

const createSchema = baseSchema.extend({
  username: required('Tên đăng nhập')
    .min(4, 'Tên đăng nhập dài 4–32 ký tự.')
    .max(32, 'Tên đăng nhập dài 4–32 ký tự.')
    .regex(USERNAME_PATTERN, USERNAME_RULE), // BR-04
  role: z.enum(ASSIGNABLE_ROLES),
  initialPassword: required('Mật khẩu khởi tạo')
    .min(8, PASSWORD_MESSAGE)
    .regex(/\p{L}/u, PASSWORD_MESSAGE)
    .regex(/\d/, PASSWORD_MESSAGE), // BR-05
});
type CreateValues = z.infer<typeof createSchema>;

const editSchema = baseSchema.extend({ status: z.enum(['ACTIVE', 'INACTIVE']) });
type EditValues = z.infer<typeof editSchema>;

interface UserEditorDialogProps {
  open: boolean;
  /** Tài khoản đang sửa; null = tạo mới. */
  user: User | null;
  onOpenChange: (open: boolean) => void;
  /** Lỗi chặn theo quy tắc (MSG-25) — trang hiện hộp thoại riêng. */
  onBlocked: (message: { title: string; description: string }) => void;
}

/** P-06 Create / Edit Account (SRS 3.3.1). Vai trò đổi ở hộp riêng (MSG-69), không sửa ở đây. */
export function UserEditorDialog(props: UserEditorDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-xl overflow-y-auto">
        {props.open ? (
          props.user ? (
            <EditForm key={props.user.id} {...props} user={props.user} />
          ) : (
            <CreateForm {...props} />
          )
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

const DUPLICATE_MESSAGE = 'Tên đăng nhập hoặc email đã tồn tại.'; // MSG-08

function FormError({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  ) : null;
}

function CreateForm({ onOpenChange }: UserEditorDialogProps) {
  const create = useCreateUser();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitted },
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { username: '', fullName: '', email: '', role: 'TRAINEE', initialPassword: '' },
  });

  // Tên đăng nhập tự tạo theo họ tên (AGVS.CT-Duy, Duy 27/11); bấm Sửa thì gõ tay, "Dùng tên tự tạo" quay lại
  const [manual, setManual] = useState(false);
  const fullName = useDebouncedValue((useWatch({ control, name: 'fullName' }) ?? '').trim(), 350);
  const suggestion = useUsernameSuggestion(fullName, !manual);
  const username = useWatch({ control, name: 'username' });
  const suggested = fullName.length > 0 ? suggestion.data?.username : undefined;
  useEffect(() => {
    if (!manual) setValue('username', suggested ?? '', { shouldValidate: isSubmitted });
  }, [manual, suggested, setValue, isSubmitted]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await create.mutateAsync({
        username: values.username.trim(),
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        role: values.role,
        initialPassword: values.initialPassword,
      });
      toast.success('Đã lưu thành công.'); // MSG-09
      onOpenChange(false);
    } catch (error) {
      const api = toApiError(error);
      if (api?.code === 'DUPLICATE') {
        // Backend báo đúng ô trùng trong details[].field (username / email); form giữ nguyên để sửa (AR-11)
        const field = api.details[0]?.field === 'email' ? 'email' : 'username';
        setError(field, { message: DUPLICATE_MESSAGE });
        return;
      }
      for (const [field, message] of Object.entries(fieldErrors(error))) {
        setError(field as FieldPath<CreateValues>, { message });
      }
      setFormError(describeApiError(error));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Tạo tài khoản</DialogTitle>
        <DialogDescription>
          Người dùng phải đổi mật khẩu khởi tạo ở lần đăng nhập đầu tiên. Gửi mật khẩu cho họ qua kênh riêng.
        </DialogDescription>
      </DialogHeader>

      <FormField id="user-fullname" label="Họ tên" error={errors.fullName?.message}>
        <Input {...register('fullName')} autoComplete="off" placeholder="vd. Cao Thành Duy" />
      </FormField>
      <FormField
        id="user-username"
        label={manual ? 'Tên đăng nhập' : 'Tên đăng nhập (tự tạo)'}
        error={errors.username?.message}
        hint={
          manual
            ? '4–32 ký tự: chữ không dấu, số, dấu chấm, gạch dưới, gạch ngang.'
            : 'Tạo từ họ tên: AGVS.<chữ đầu họ và đệm>-<Tên>, trùng thì thêm số. Đăng nhập không phân biệt hoa thường.'
        }
      >
        {manual ? (
          <div className="flex gap-2">
            <Input
              {...register('username')}
              className="font-mono"
              autoComplete="off"
              spellCheck={false}
              autoFocus
            />
            <Button type="button" variant="outline" onClick={() => setManual(false)} className="shrink-0">
              <RotateCcw aria-hidden /> Dùng tên tự tạo
            </Button>
          </div>
        ) : (
          <div className="flex min-h-12 items-center gap-3 rounded-xl border border-dashed border-border bg-muted/40 py-1.5 pr-1.5 pl-4">
            <output
              aria-live="polite"
              className={
                username
                  ? 'min-w-0 flex-1 truncate font-mono text-base font-semibold'
                  : 'min-w-0 flex-1 text-sm text-muted-foreground'
              }
            >
              {username || (fullName ? 'Họ tên chưa có chữ để tạo tên' : 'Nhập họ tên để tạo tên đăng nhập')}
            </output>
            {suggestion.isFetching ? (
              <LoaderCircle className="size-4 animate-spin text-muted-foreground" aria-label="Đang tạo tên" />
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setManual(true)}
              aria-label="Sửa tên đăng nhập"
            >
              <PencilLine aria-hidden /> Sửa
            </Button>
          </div>
        )}
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="user-email" label="Email" error={errors.email?.message}>
          <Input {...register('email')} type="email" autoComplete="off" />
        </FormField>
        <FormField id="user-role" label="Vai trò" error={errors.role?.message}>
          <NativeSelect {...register('role')}>
            {ASSIGNABLE_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      <div className="grid gap-2">
        <FormField
          id="user-password"
          label="Mật khẩu khởi tạo"
          error={errors.initialPassword?.message}
          hint="Ít nhất 8 ký tự, gồm cả chữ và số."
        >
          <Input
            {...register('initialPassword')}
            className="font-mono"
            autoComplete="new-password"
            spellCheck={false}
          />
        </FormField>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => setValue('initialPassword', generatePassword(), { shouldValidate: true })}
        >
          <Sparkles aria-hidden /> Tạo mật khẩu ngẫu nhiên
        </Button>
      </div>

      <FormError message={formError} />

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={create.isPending}
        >
          Huỷ
        </Button>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Tạo tài khoản
        </Button>
      </DialogFooter>
    </form>
  );
}

function EditForm({ user, onOpenChange, onBlocked }: UserEditorDialogProps & { user: User }) {
  const update = useUpdateUser();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { fullName: user.fullName, email: user.email, status: user.status },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await update.mutateAsync({
        id: user.id,
        body: {
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          status: values.status,
          rowVersion: user.rowVersion,
        },
      });
      toast.success('Đã lưu thành công.'); // MSG-09
      onOpenChange(false);
    } catch (error) {
      const api = toApiError(error);
      if (api?.code === 'DUPLICATE') {
        setError('email', { message: DUPLICATE_MESSAGE });
        return;
      }
      if (api?.code === 'LAST_ADMIN') {
        onOpenChange(false);
        onBlocked(lastAdminMessage);
        return;
      }
      for (const [field, message] of Object.entries(fieldErrors(error))) {
        setError(field as FieldPath<EditValues>, { message });
      }
      setFormError(describeApiError(error));
    }
  });

  const statuses = Object.keys(STATUS_LABELS) as AccountStatus[];

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Sửa tài khoản</DialogTitle>
        <DialogDescription>
          Tên đăng nhập không đổi được. Vô hiệu hoá thì người dùng bị đăng xuất ngay; tài khoản không bao giờ
          bị xoá.
        </DialogDescription>
      </DialogHeader>

      <dl className="grid grid-cols-2 gap-3 rounded-md bg-muted/40 px-3 py-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Tên đăng nhập</dt>
          <dd className="font-mono break-all">{user.username}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Vai trò</dt>
          <dd>{ROLE_LABELS[user.role]}</dd>
        </div>
      </dl>

      <FormField id="user-fullname" label="Họ tên" error={errors.fullName?.message}>
        <Input {...register('fullName')} autoComplete="off" />
      </FormField>
      <FormField id="user-email" label="Email" error={errors.email?.message}>
        <Input {...register('email')} type="email" autoComplete="off" />
      </FormField>
      <FormField id="user-status" label="Trạng thái" error={errors.status?.message}>
        <NativeSelect {...register('status')}>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </NativeSelect>
      </FormField>

      <FormError message={formError} />

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={update.isPending}
        >
          Huỷ
        </Button>
        <Button type="submit" disabled={update.isPending}>
          {update.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Lưu
        </Button>
      </DialogFooter>
    </form>
  );
}
