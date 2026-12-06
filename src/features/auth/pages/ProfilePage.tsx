import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  AtSign,
  CircleAlert,
  CircleCheck,
  IdCard,
  KeyRound,
  LoaderCircle,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { z } from 'zod';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/shared/components/FormField';
import { ROUTES } from '@/shared/constants/routes';
import { usePortalTheme } from '@/shared/hooks/portalTheme';

import { useAuth, useCurrentUser } from '../hooks/useAuth';
import { PASSWORD_SECTION_ID, ROLE_LABELS } from '../types';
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

/** "Nguyễn Văn An" → "NA" (chữ đầu họ + chữ đầu tên). */
function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase() || '?';
}

/**
 * P-13 Hồ sơ (SRS 3.2.3) dạng trang `/portal/profile` (Duy 27/11: trang riêng thay hộp thoại): thẻ tài khoản (chỉ xem),
 * đổi mật khẩu, bảo mật và tuỳ chọn giao diện. Tài khoản có mustChangePassword (BR-05): PortalLayout chuyển mọi màn về đây,
 * trang hiện MSG-20 và chỉ còn đổi mật khẩu hoặc đăng xuất.
 */
export function ProfilePage() {
  const user = useCurrentUser();
  const { logout } = useAuth();
  const { hash } = useLocation();
  const forced = user.mustChangePassword;
  const passwordRef = useRef<HTMLElement>(null);

  // Mở từ "Đổi mật khẩu" (#doi-mat-khau) hoặc bị bắt đổi mật khẩu: cuộn tới khối đổi mật khẩu, đặt con trỏ vào ô đầu
  useEffect(() => {
    if (hash !== `#${PASSWORD_SECTION_ID}` && !forced) return;
    passwordRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    passwordRef.current?.querySelector('input')?.focus({ preventScroll: true });
  }, [hash, forced]);

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Hồ sơ</h1>
          <p className="text-sm text-muted-foreground">
            Thông tin tài khoản và mật khẩu đăng nhập Portal của bạn.
          </p>
        </div>
        {forced ? null : (
          <Button variant="outline" asChild>
            <Link to={ROUTES.portal}>
              Về tổng quan <ArrowRight aria-hidden />
            </Link>
          </Button>
        )}
      </div>

      {forced ? (
        <div
          role="alert"
          className="flex gap-3 rounded-3xl border border-brand/30 bg-brand/8 p-4 text-sm text-foreground"
        >
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
          <div className="grid gap-1">
            <p className="font-semibold">Cần đổi mật khẩu trước khi tiếp tục</p>
            <p>{MSG_20}</p>
          </div>
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="grid gap-6">
          <AccountCard />
          {forced ? null : <PreferencesCard />}
        </div>
        <div className="grid gap-6">
          <section
            ref={passwordRef}
            id={PASSWORD_SECTION_ID}
            aria-labelledby="password-title"
            className="scroll-mt-24 rounded-3xl border border-border bg-card p-6"
          >
            <CardHead
              icon={KeyRound}
              id="password-title"
              title="Đổi mật khẩu"
              hint="Đổi xong, các phiên đăng nhập khác (Portal và Launcher) bị đăng xuất."
            />
            <PasswordForm forced={forced} onLogout={() => void logout()} />
          </section>
          <SecurityCard />
        </div>
      </div>
    </div>
  );
}

function CardHead({
  icon: Icon,
  id,
  title,
  hint,
}: {
  icon: LucideIcon;
  id: string;
  title: string;
  hint?: string;
}) {
  return (
    <header className="mb-5 flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary">
        <Icon className="size-[1.125rem]" aria-hidden />
      </span>
      <span className="grid gap-0.5">
        <h2 id={id} className="text-base font-semibold">
          {title}
        </h2>
        {hint ? <span className="text-sm text-muted-foreground">{hint}</span> : null}
      </span>
    </header>
  );
}

function AccountCard() {
  const user = useCurrentUser();
  const rows: { icon: LucideIcon; label: string; value: ReactNode }[] = [
    { icon: UserRound, label: 'Họ tên', value: user.fullName },
    { icon: IdCard, label: 'Tên đăng nhập', value: <span className="font-mono">{user.username}</span> },
    {
      icon: AtSign,
      label: 'Email',
      value: user.email ?? <span className="text-muted-foreground">Chưa có</span>,
    },
  ];
  return (
    <section
      aria-labelledby="account-title"
      className="overflow-hidden rounded-3xl border border-border bg-card"
    >
      <div className="flex flex-col items-center gap-3 bg-primary px-6 pt-8 pb-6 text-center text-primary-foreground">
        <span
          aria-hidden
          className="grid size-20 place-items-center rounded-full bg-primary-foreground text-2xl font-bold text-primary ring-4 ring-primary-foreground/20"
        >
          {initials(user.fullName)}
        </span>
        <div className="grid gap-1">
          <h2 id="account-title" className="text-lg font-semibold">
            {user.fullName}
          </h2>
          <p className="font-mono text-sm text-on-ink-muted">{user.username}</p>
        </div>
        <Badge className="bg-primary-foreground text-primary hover:bg-primary-foreground">
          {ROLE_LABELS[user.role]}
        </Badge>
      </div>
      <dl className="grid gap-4 p-6 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex items-start gap-3">
            <r.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <div className="grid min-w-0 gap-0.5">
              <dt className="text-xs text-muted-foreground">{r.label}</dt>
              <dd className="font-medium break-all">{r.value}</dd>
            </div>
          </div>
        ))}
        <p className="rounded-2xl bg-secondary px-4 py-3 text-xs text-muted-foreground">
          Họ tên, email và vai trò do quản trị viên quản lý. Cần sửa thì liên hệ quản trị viên.
        </p>
      </dl>
    </section>
  );
}

function PreferencesCard() {
  const { theme, toggle } = usePortalTheme();
  const dark = theme === 'dark';
  return (
    <section aria-labelledby="prefs-title" className="rounded-3xl border border-border bg-card p-6">
      <CardHead
        icon={dark ? Moon : Sun}
        id="prefs-title"
        title="Giao diện"
        hint="Lưu trên trình duyệt này."
      />
      <div
        className="grid grid-cols-2 gap-2 rounded-full bg-secondary p-1"
        role="radiogroup"
        aria-label="Giao diện"
      >
        {[
          { value: 'light', label: 'Sáng', icon: Sun },
          { value: 'dark', label: 'Tối', icon: Moon },
        ].map((o) => {
          const on = theme === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => (on ? undefined : toggle())}
              className={
                on
                  ? 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground'
                  : 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground'
              }
            >
              <o.icon className="size-4" aria-hidden />
              {o.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function SecurityCard() {
  const tips = [
    'Phiên đăng nhập Portal kéo dài tối đa 8 giờ; hết phiên thì đăng nhập lại.',
    'Nhập sai mật khẩu 5 lần, tài khoản bị khoá 15 phút (tính chung với Launcher).',
    'Quên mật khẩu: liên hệ quản trị viên để được cấp mật khẩu tạm, đăng nhập lần đầu phải đổi.',
    'Không dùng chung mật khẩu với tài khoản khác và không chia sẻ cho người khác.',
  ];
  return (
    <section aria-labelledby="security-title" className="rounded-3xl border border-border bg-card p-6">
      <CardHead icon={ShieldCheck} id="security-title" title="Bảo mật tài khoản" />
      <ul className="grid gap-2.5 text-sm">
        {tips.map((t) => (
          <li key={t} className="flex gap-2.5">
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PasswordForm({ forced, onLogout }: { forced: boolean; onLogout: () => void }) {
  const { changePassword } = useAuth();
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

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setFormError(null);
    setSaved(false);
    try {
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
    <form className="grid gap-4" onSubmit={onSubmit} noValidate>
      {formError ? (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/8 px-4 py-3 text-sm font-medium text-destructive"
        >
          {formError}
        </p>
      ) : null}
      {saved ? (
        <p
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-success/10 px-4 py-3 text-sm font-medium text-success"
        >
          <CircleCheck className="size-4 shrink-0" aria-hidden /> Đã đổi mật khẩu. Các phiên đăng nhập khác đã
          bị đăng xuất.
        </p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2 md:max-w-[calc(50%-0.5rem)]">
          <FormField id="currentPassword" label="Mật khẩu hiện tại" error={errors.currentPassword?.message}>
            <Input type="password" autoComplete="current-password" {...register('currentPassword')} />
          </FormField>
        </div>
        <FormField
          id="newPassword"
          label="Mật khẩu mới"
          hint="Ít nhất 8 ký tự, gồm chữ cái và chữ số."
          error={errors.newPassword?.message}
        >
          <Input type="password" autoComplete="new-password" {...register('newPassword')} />
        </FormField>
        <FormField id="confirmPassword" label="Nhập lại mật khẩu mới" error={errors.confirmPassword?.message}>
          <Input type="password" autoComplete="new-password" {...register('confirmPassword')} />
        </FormField>
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        {forced ? (
          <Button type="button" variant="ghost" onClick={onLogout}>
            <LogOut aria-hidden /> Đăng xuất
          </Button>
        ) : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Lưu mật khẩu
        </Button>
      </div>
    </form>
  );
}
