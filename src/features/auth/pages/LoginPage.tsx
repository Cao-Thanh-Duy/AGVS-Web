import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Moon,
  Sun,
  UserRound,
} from 'lucide-react';
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';

import { SimulationLogo } from '@/shared/components/BrandLogos';
import { usePortalTheme } from '@/shared/hooks/portalTheme';
import { MEDIA } from '@/shared/constants/media';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';

import { FullPageSpinner } from '../components/FullPageSpinner';
import { LAP_MS, type LoginVehicle } from '../components/loginVehicles';
import { useAuth } from '../hooks/useAuth';
import { describeLoginError, MSG_21, MSG_30_PORTAL } from '../utils/authErrors';

// Khớp LoginRequest trong openapi.yaml (username 4–32 ký tự)
const schema = z.object({
  username: z.string().trim().min(4, 'Tên đăng nhập có 4–32 ký tự.').max(32, 'Tên đăng nhập có 4–32 ký tự.'),
  password: z.string().min(1, 'Nhập mật khẩu.'),
});
type LoginForm = z.infer<typeof schema>;

const NETWORK_RETRY_MS = 5_000; // MSG-19: mở lại nút Đăng nhập sau 5 giây
const VEHICLES = [
  { id: 'f16d', name: 'BLISS-FOX F16D', role: 'Kéo đẩy tàu bay', image: MEDIA.vehicles.f16d.front34 },
  { id: 'f4d', name: 'BLISS-FOX F4D', role: 'Xe đầu kéo', image: MEDIA.vehicles.f4d.front34 },
] as const satisfies readonly { id: LoginVehicle; name: string; role: string; image: string }[];

// three.js nặng: tách chunk riêng, chỉ nạp khi vẽ khung 3D
const LoginVehicleStage = lazy(() =>
  import('../components/LoginVehicleStage').then((m) => ({ default: m.LoginVehicleStage })),
);

const ROLES = ['Quản trị viên', 'Quản lý đào tạo', 'Giảng viên'];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

/** W-01 Đăng nhập Portal (thiết kế Portal v2): cảnh quay mô phỏng bên trái, biểu mẫu bên phải. */
export function LoginPage() {
  const { state, login } = useAuth();
  const { theme, toggle: toggleTheme } = usePortalTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? ROUTES.portal;

  const [formError, setFormError] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState(0);
  const [retryBlocked, setRetryBlocked] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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

  const onSubmit = handleSubmit(
    async (values) => {
      setFormError(null);
      try {
        await login(values);
        navigate(from, { replace: true });
      } catch (error) {
        const view = describeLoginError(error);
        setFormError(view.message);
        setErrorKey((k) => k + 1);
        for (const [field, message] of Object.entries(view.fields)) {
          if (field === 'username' || field === 'password') setError(field, { message });
        }
        if (view.network) setRetryBlocked(true);
        else resetField('password'); // MSG-01: xoá ô mật khẩu sau khi sai
      }
    },
    () => setErrorKey((k) => k + 1),
  );

  const shownError = formError ?? notice;
  const busy = isSubmitting || retryBlocked;

  return (
    <main className="min-h-dvh bg-background p-3 sm:p-4 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(26rem,0.9fr)] lg:gap-4">
      <VehiclePanel />

      <section className="flex min-h-[calc(100dvh-14rem)] flex-col px-3 py-8 sm:px-8 lg:min-h-0 lg:py-6">
        <div className="login-rise flex items-center justify-between gap-3">
          <Link
            to={ROUTES.home}
            className="inline-flex w-fit items-center gap-2 rounded-full py-2 pr-4 pl-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden /> Về trang giới thiệu
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
            className="grid size-11 cursor-pointer place-items-center rounded-full bg-muted text-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
          >
            {theme === 'dark' ? (
              <Sun className="size-5" aria-hidden />
            ) : (
              <Moon className="size-5" aria-hidden />
            )}
          </button>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 py-10">
          <header className="grid gap-3">
            <span
              className="login-rise grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg"
              style={delay(60)}
            >
              <SimulationLogo className="size-8" aria-hidden />
            </span>
            <p
              className="login-rise text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase"
              style={delay(120)}
            >
              AGVS Portal
            </p>
            <h1 className="login-rise text-3xl font-semibold tracking-tight sm:text-4xl" style={delay(180)}>
              Chào mừng trở lại
            </h1>
            <p className="login-rise text-sm text-muted-foreground" style={delay(240)}>
              Đăng nhập để quản lý tài khoản, nội dung mô phỏng và đào tạo.
            </p>
          </header>

          <form className="grid gap-4" onSubmit={onSubmit} noValidate>
            {shownError ? (
              <div
                key={errorKey}
                role="alert"
                className="login-shake flex gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/8 p-3.5 text-sm text-destructive"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{shownError}</span>
              </div>
            ) : null}

            <Field
              id="username"
              label="Tên đăng nhập"
              error={errors.username?.message}
              icon={UserRound}
              style={delay(300)}
            >
              <input
                id="username"
                autoComplete="username"
                autoFocus
                placeholder="vd. nguyenvana"
                aria-invalid={errors.username ? true : undefined}
                aria-describedby={errors.username ? 'username-error' : undefined}
                className={inputClass}
                {...register('username')}
              />
            </Field>

            <Field
              id="password"
              label="Mật khẩu"
              error={errors.password?.message}
              icon={LockKeyhole}
              style={delay(360)}
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  aria-pressed={showPassword}
                  title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="grid size-9 cursor-pointer place-items-center rounded-full text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden />
                  ) : (
                    <Eye className="size-4" aria-hidden />
                  )}
                </button>
              }
            >
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Mật khẩu của bạn"
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? 'password-error' : undefined}
                className={cn(inputClass, 'pr-12')}
                {...register('password')}
              />
            </Field>

            <button
              type="submit"
              disabled={busy}
              className="login-rise group mt-2 inline-flex h-13 w-full cursor-pointer items-center justify-between rounded-full bg-primary py-1.5 pr-1.5 pl-6 text-[0.95rem] font-semibold text-primary-foreground outline-none transition-[transform,opacity] hover:opacity-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              style={delay(420)}
            >
              {isSubmitting ? 'Đang đăng nhập…' : retryBlocked ? 'Thử lại sau giây lát' : 'Đăng nhập'}
              <span className="grid size-10 place-items-center rounded-full bg-primary-foreground text-primary transition-transform duration-300 group-hover:translate-x-0.5 group-disabled:translate-x-0">
                {isSubmitting ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                )}
              </span>
            </button>

            <p
              className="login-rise text-center text-xs leading-relaxed text-muted-foreground"
              style={delay(480)}
            >
              Quên mật khẩu? Liên hệ quản trị viên để được cấp mật khẩu tạm.
              <br />
              Học viên đăng nhập bằng AGVS Launcher, không dùng Portal.
            </p>
          </form>
        </div>

        <p className="login-rise text-center text-xs text-muted-foreground" style={delay(540)}>
          AGVS · Mô phỏng phương tiện mặt đất sân bay
        </p>
      </section>
    </main>
  );
}

const inputClass =
  'h-12 w-full min-w-0 rounded-full border border-transparent bg-muted pr-4 pl-11 text-[0.95rem] outline-none transition-colors placeholder:text-muted-foreground/70 hover:border-border focus:border-foreground/40 focus:bg-card focus-visible:ring-4 focus-visible:ring-ring/15 aria-invalid:border-destructive/60 aria-invalid:bg-destructive/5';

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  icon: typeof UserRound;
  style?: CSSProperties;
  trailing?: ReactNode;
  children: ReactNode;
}

function Field({ id, label, error, icon: Icon, style, trailing, children }: FieldProps) {
  return (
    <div className="login-rise grid gap-1.5" style={style}>
      <label htmlFor={id} className="pl-1 text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <Icon
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        {children}
        {trailing ? <span className="absolute top-1/2 right-1.5 -translate-y-1/2">{trailing}</span> : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="pl-1 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** WebGL lỗi (máy cũ, driver) thì hiện ảnh tách nền của xe thay vì khung trống. Error boundary bắt buộc là class. */
class StageBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Khung trái: model 3D xuất từ Unity, F16D xoay đủ một vòng rồi tới F4D, lặp mãi; tên xe + thanh tiến độ bấm để chọn xe.
 * Giảm chuyển động: ảnh tách nền đứng yên, chỉ đổi khi bấm.
 */
function VehiclePanel() {
  const [index, setIndex] = useState(0);
  const [still] = useState(prefersReducedMotion);
  const vehicle = VEHICLES[index] ?? VEHICLES[0];
  const next = useCallback(() => setIndex((i) => (i + 1) % VEHICLES.length), []);
  const image = <img src={vehicle.image} alt="" className="size-full object-contain p-10" />;

  return (
    <aside
      aria-label="Xe trong bản mô phỏng AGVS"
      className="relative isolate h-64 overflow-hidden rounded-[2rem] bg-[#0e0f11] text-white sm:h-80 lg:h-auto lg:min-h-[calc(100dvh-2rem)]"
    >
      {/* nền: quầng sáng dưới xe + lưới sân đỗ mờ */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(60%_45%_at_50%_62%,rgba(255,255,255,0.14),transparent_70%)]"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [mask-image:linear-gradient(to_top,black,transparent)] bg-[size:48px_48px]"
      />

      <div aria-hidden className="absolute inset-x-0 top-[16%] bottom-[30%] lg:top-[12%] lg:bottom-[38%]">
        {still ? (
          image
        ) : (
          <StageBoundary fallback={image}>
            <Suspense fallback={image}>
              <LoginVehicleStage vehicle={vehicle.id} onLap={next} />
            </Suspense>
          </StageBoundary>
        )}
      </div>

      <div className="pointer-events-none relative flex h-full flex-col gap-6 p-6 sm:p-8 lg:p-10">
        <div className="login-rise flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-white/12 backdrop-blur-md">
            <SimulationLogo className="size-6" aria-hidden />
          </span>
          <span className="grid">
            <span className="text-sm font-bold tracking-wide">AGVS</span>
            <span className="text-xs text-white/70">Airport Ground Vehicle Simulation</span>
          </span>
        </div>

        <div className="mt-auto grid gap-5 max-lg:hidden">
          <h2
            className="login-rise max-w-xl text-3xl leading-[1.1] font-semibold tracking-tight xl:text-4xl"
            style={delay(120)}
          >
            Đào tạo lái xe kéo đẩy tàu bay và xe đầu kéo trong mô phỏng.
          </h2>
          <ul className="login-rise flex flex-wrap gap-2" style={delay(200)} aria-label="Vai trò dùng Portal">
            {ROLES.map((r) => (
              <li
                key={r}
                className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium backdrop-blur-md"
              >
                {r}
              </li>
            ))}
          </ul>
        </div>

        <div className="login-rise flex items-end justify-between gap-4 max-lg:mt-auto" style={delay(280)}>
          <div className="grid gap-1" aria-live="polite">
            <span className="text-[11px] tracking-[0.16em] text-white/60 uppercase">{vehicle.role}</span>
            <span className="text-lg font-semibold">{vehicle.name}</span>
          </div>
          <div className="pointer-events-auto flex gap-1.5" role="group" aria-label="Chọn xe">
            {VEHICLES.map((v, i) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={v.name}
                aria-pressed={i === index}
                className="relative h-1.5 w-12 cursor-pointer overflow-hidden rounded-full bg-white/25 outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {i === index ? (
                  <span
                    key={`${v.id}-${index}`}
                    className={cn('absolute inset-0 rounded-full bg-white', !still && 'login-progress')}
                    style={{ '--t': `${LAP_MS}ms` } as CSSProperties}
                  />
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
