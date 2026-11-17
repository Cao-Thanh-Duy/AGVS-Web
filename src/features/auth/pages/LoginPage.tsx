import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SimulationLogo } from '@/shared/components/BrandLogos';
import { FormField } from '@/shared/components/FormField';
import { ROUTES } from '@/shared/constants/routes';

import { FullPageSpinner } from '../components/FullPageSpinner';
import { useAuth } from '../hooks/useAuth';
import { describeLoginError, MSG_21, MSG_30_PORTAL } from '../utils/authErrors';

// Khớp LoginRequest trong openapi.yaml (username 4–32 ký tự)
const schema = z.object({
  username: z.string().trim().min(4, 'Tên đăng nhập có 4–32 ký tự.').max(32, 'Tên đăng nhập có 4–32 ký tự.'),
  password: z.string().min(1, 'Nhập mật khẩu.'),
});
type LoginForm = z.infer<typeof schema>;

const NETWORK_RETRY_MS = 5_000; // MSG-19: mở lại nút Đăng nhập sau 5 giây

/** W-01 — bản tối thiểu của WEB-01; WEB-02 (#25) hoàn thiện thông báo và đổi mật khẩu lần đầu. */
export function LoginPage() {
  const { state, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? ROUTES.portal;

  const [formError, setFormError] = useState<string | null>(null);
  const [retryBlocked, setRetryBlocked] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(schema), defaultValues: { username: '', password: '' } });

  useEffect(() => {
    if (!retryBlocked) return;
    const timer = window.setTimeout(() => setRetryBlocked(false), NETWORK_RETRY_MS);
    return () => window.clearTimeout(timer);
  }, [retryBlocked]);

  if (state.status === 'checking') return <FullPageSpinner />;
  if (state.status === 'authenticated') return <Navigate to={from} replace />;

  const notice =
    state.reason === 'expired' ? MSG_21 : state.reason === 'roleNotAllowed' ? MSG_30_PORTAL : null;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await login(values);
      navigate(from, { replace: true });
    } catch (error) {
      const view = describeLoginError(error);
      setFormError(view.message);
      for (const [field, message] of Object.entries(view.fields)) {
        if (field === 'username' || field === 'password') setError(field, { message });
      }
      if (view.network) setRetryBlocked(true);
      else resetField('password'); // MSG-01: xoá ô mật khẩu sau khi sai
    }
  });

  const shownError = formError ?? notice;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-secondary px-4 py-10">
      <Card className="w-full max-w-sm shadow-sm">
        <CardHeader>
          <p className="flex items-center gap-2 text-xs font-semibold tracking-widest text-brand uppercase">
            <SimulationLogo className="size-5" />
            AGVS Portal
          </p>
          <CardTitle className="text-2xl">Đăng nhập</CardTitle>
          <CardDescription>Dành cho quản trị viên, quản lý đào tạo và giảng viên.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={onSubmit} noValidate>
            {shownError ? (
              <div
                role="alert"
                className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/8 p-3 text-sm text-destructive"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{shownError}</span>
              </div>
            ) : null}
            <FormField id="username" label="Tên đăng nhập" error={errors.username?.message}>
              <Input autoComplete="username" autoFocus {...register('username')} />
            </FormField>
            <FormField id="password" label="Mật khẩu" error={errors.password?.message}>
              <Input type="password" autoComplete="current-password" {...register('password')} />
            </FormField>
            <Button type="submit" className="w-full" disabled={isSubmitting || retryBlocked}>
              {isSubmitting ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
              Đăng nhập
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Quên mật khẩu? Liên hệ quản trị viên để được cấp mật khẩu tạm.
            </p>
          </form>
        </CardContent>
      </Card>
      <Link to={ROUTES.home} className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        Về trang giới thiệu AGVS
      </Link>
    </main>
  );
}
