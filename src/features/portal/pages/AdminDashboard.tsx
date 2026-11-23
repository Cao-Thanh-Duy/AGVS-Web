import { ArrowRight } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';

import { ACTION_LABELS, TARGET_LABELS } from '@/features/audit';
import { ROLE_LABELS, type UserRole } from '@/features/auth';
import { RELEASE_APP_LABELS, useClientReleases, type ClientRelease } from '@/features/releases';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';
import { formatDate, formatDateTime, formatDayMonth, formatLongDate } from '@/shared/utils/format';

import {
  useDailyLogins,
  useInactiveUserCount,
  useRecentAudit,
  useUsersByRole,
  type DayCount,
} from '../api/adminDashboardApi';
import { useDashboard } from '../api/dashboardApi';

const card = 'rounded-3xl border border-border bg-card p-5';

/** Màu theo vai trò (bảng màu biểu đồ đã kiểm mù màu, --p-c1..4). Luôn kèm chữ + số ở chú giải. */
const ROLE_COLOR: Record<UserRole, string> = {
  TRAINEE: 'var(--p-c1)',
  INSTRUCTOR: 'var(--p-c2)',
  TRAINING_MANAGER: 'var(--p-c3)',
  ADMIN: 'var(--p-c4)',
};

/** W-02 Tổng quan của Admin: số liệu, lượt đăng nhập 14 ngày, tài khoản theo vai trò, thao tác + bản phát hành gần đây. */
export function AdminDashboard() {
  const dashboard = useDashboard();
  const logins = useDailyLogins(14);
  const inactive = useInactiveUserCount();
  const simulator = useClientReleases({ app: 'SIMULATOR', page: 1, pageSize: 5 });
  const launcher = useClientReleases({ app: 'LAUNCHER', page: 1, pageSize: 5 });

  const today = logins.data[logins.data.length - 1]?.count;
  const total14 = logins.data.reduce((a, d) => a + (d.count ?? 0), 0);
  const current = (rows: readonly ClientRelease[] | undefined) => rows?.find((r) => r.status === 'PUBLISHED');
  const sim = current(simulator.data?.items);
  const lau = current(launcher.data?.items);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <p className="font-mono text-xs text-muted-foreground">W-02</p>
          <h1 className="text-2xl font-semibold tracking-tight">Tổng quan hệ thống</h1>
        </div>
        <p className="text-sm text-muted-foreground">{formatLongDate(new Date())}</p>
      </div>

      {dashboard.isError ? <StateBox tone="error">{describeApiError(dashboard.error)}</StateBox> : null}

      <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat
          label="Tài khoản đang hoạt động"
          value={dashboard.data?.activeUserCount}
          sub={inactive.data != null ? `${inactive.data} tài khoản đã vô hiệu` : undefined}
        />
        <Stat
          label="Lượt đăng nhập hôm nay"
          value={today}
          sub={logins.isPending ? undefined : `${total14} lượt trong 14 ngày`}
        />
        <Stat
          label="Simulation Client đang phát hành"
          value={sim?.version}
          mono
          sub={sim ? `Phát hành ${formatDate(sim.releasedAt)}` : undefined}
        />
        <Stat
          ink
          label="Launcher đang phát hành"
          value={lau?.version ?? dashboard.data?.publishedClientVersion}
          mono
          sub={lau ? `Phát hành ${formatDate(lau.releasedAt)}` : undefined}
        />
      </dl>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <LoginChart data={logins.data} pending={logins.isPending} error={logins.error} total={total14} />
        <RolesCard />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <RecentAuditCard />
        <section aria-labelledby="rel-title" className={cn(card, 'grid content-start gap-3')}>
          <CardTitle id="rel-title" to={ROUTES.releases} link="Bản phát hành">
            Bản phát hành gần đây
          </CardTitle>
          {[...(simulator.data?.items ?? []).slice(0, 2), ...(launcher.data?.items ?? []).slice(0, 2)]
            .length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {simulator.isPending || launcher.isPending ? 'Đang tải…' : 'Chưa có bản phát hành nào.'}
            </p>
          ) : (
            <ul className="grid gap-2">
              {[
                ...(simulator.data?.items ?? []).slice(0, 2),
                ...(launcher.data?.items ?? []).slice(0, 2),
              ].map((r, i) => (
                <li
                  key={`${r.app}-${r.id}-${i}`}
                  className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-3"
                >
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="text-sm font-semibold">
                      {RELEASE_APP_LABELS[r.app]} <span className="font-mono">{r.version}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(r.releasedAt)} · {r.publishedBy}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-semibold',
                      r.status === 'PUBLISHED'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-card text-muted-foreground',
                    )}
                  >
                    {r.status === 'PUBLISHED'
                      ? 'Đang phát hành'
                      : r.status === 'WITHDRAWN'
                        ? 'Đã thu hồi'
                        : 'Đã thay'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  mono,
  ink,
}: {
  label: string;
  value: number | string | null | undefined;
  sub?: string;
  mono?: boolean;
  ink?: boolean;
}) {
  return (
    <div
      className={cn(
        'grid content-start gap-1.5 rounded-3xl p-5',
        ink ? 'bg-primary text-primary-foreground' : 'border border-border bg-card',
      )}
    >
      <dt className={cn('text-[0.8125rem]', ink ? 'text-on-ink-muted' : 'text-muted-foreground')}>{label}</dt>
      <dd className={cn('text-3xl font-bold', mono && 'font-mono text-[1.75rem]')}>{value ?? '—'}</dd>
      {sub ? <dd className={cn('text-xs', ink ? 'text-on-ink-muted' : 'text-fg-2')}>{sub}</dd> : null}
    </div>
  );
}

function CardTitle({
  id,
  children,
  to,
  link,
}: {
  id: string;
  children: ReactNode;
  to?: string;
  link?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <h2 id={id} className="flex-1 text-lg font-semibold">
        {children}
      </h2>
      {to && link ? (
        <Link
          to={to}
          className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-muted-foreground hover:text-foreground"
        >
          {link} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}

/** Cột theo ngày, trục 0 – mốc tròn; rê chuột hiện số. Bảng ẩn cho trình đọc màn hình. */
function LoginChart({
  data,
  pending,
  error,
  total,
}: {
  data: readonly DayCount[];
  pending: boolean;
  error: unknown;
  total: number;
}) {
  const max = Math.max(1, ...data.map((d) => d.count ?? 0));
  const step = niceStep(max / 3);
  const top = step * 3;

  return (
    <section aria-labelledby="login-title" className={cn(card, 'grid content-start gap-4')}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="grid flex-1 gap-1">
          <h2 id="login-title" className="text-lg font-semibold">
            Lượt đăng nhập 14 ngày
          </h2>
          <p className="text-[0.8125rem] text-fg-2">
            <b className="text-foreground">{pending ? '…' : total}</b> lượt đăng nhập (Launcher và Portal)
          </p>
        </div>
        <Link
          to={`${ROUTES.auditLogs}?action=LOGIN`}
          className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-muted-foreground hover:text-foreground"
        >
          Xem nhật ký <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      {error ? (
        <StateBox tone="error">{describeApiError(error)}</StateBox>
      ) : (
        <>
          <div className="flex gap-2.5" aria-hidden>
            <div className="flex h-44 w-8 shrink-0 flex-col justify-between text-right text-[0.6875rem] text-muted-foreground">
              <span>{top}</span>
              <span>{step * 2}</span>
              <span>{step}</span>
              <span>0</span>
            </div>
            <div className="relative flex h-44 flex-1 items-end gap-1.5 border-b border-border">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="absolute inset-x-0 border-t border-dashed border-border"
                  style={{ top: `${(i * 100) / 3}%` }}
                />
              ))}
              {data.map((d, i) => {
                const h = d.count == null ? 0 : Math.max(2, (d.count / top) * 100);
                const last = i === data.length - 1;
                return (
                  <div key={d.day.toISOString()} className="group relative flex h-full flex-1 items-end">
                    <span className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-primary px-2 py-1 text-[0.6875rem] font-semibold whitespace-nowrap text-primary-foreground opacity-0 transition-opacity group-hover:opacity-100">
                      {formatDayMonth(d.day)} · {d.count ?? '…'}
                    </span>
                    <span
                      className={cn(
                        'block w-full rounded-t-md transition-[height] duration-500',
                        pending && 'animate-pulse',
                      )}
                      style={{
                        height: `${pending ? 8 : h}%`,
                        background: 'var(--p-c1)',
                        opacity: last ? 1 : 0.7,
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex gap-1.5 pl-[2.625rem] text-[0.6875rem] text-muted-foreground" aria-hidden>
            {data.map((d, i) => (
              <span key={d.day.toISOString()} className="flex-1 text-center">
                {i % 2 === 1 ? formatDayMonth(d.day) : ''}
              </span>
            ))}
          </div>
          <table className="sr-only">
            <caption>Lượt đăng nhập theo ngày</caption>
            <thead>
              <tr>
                <th>Ngày</th>
                <th>Lượt</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.day.toISOString()}>
                  <td>{formatDayMonth(d.day)}</td>
                  <td>{d.count ?? 'đang tải'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

/** Bước trục tròn (1, 2, 5 × 10^n) không nhỏ hơn `x`. */
function niceStep(x: number): number {
  if (x <= 1) return 1;
  const p = 10 ** Math.floor(Math.log10(x));
  const m = x / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

function RolesCard() {
  const roles = useUsersByRole();
  const sum = roles.data.reduce((a, r) => a + (r.count ?? 0), 0);
  // Vòng tròn chia theo tỉ lệ, khe 0,6% màu nền thẻ giữa các phần.
  const parts = roles.data.filter((r) => (r.count ?? 0) > 0);
  const stops = parts.map((r, i) => {
    const from = (parts.slice(0, i).reduce((a, p) => a + (p.count ?? 0), 0) / Math.max(1, sum)) * 100;
    const to = from + ((r.count ?? 0) / Math.max(1, sum)) * 100;
    const gap = Math.max(from, to - 0.6);
    return `${ROLE_COLOR[r.role]} ${from}% ${gap}%, var(--p-card) ${gap}% ${to}%`;
  });
  const donut: CSSProperties = {
    background: stops.length ? `conic-gradient(${stops.join(', ')})` : 'var(--p-surface)',
  };

  return (
    <section aria-labelledby="role-title" className={cn(card, 'grid content-start gap-4')}>
      <CardTitle id="role-title" to={ROUTES.users} link="Người dùng">
        Tài khoản theo vai trò
      </CardTitle>
      {roles.error ? (
        <StateBox tone="error">{describeApiError(roles.error)}</StateBox>
      ) : (
        <div className="flex flex-wrap items-center gap-6">
          <div
            className={cn(
              'grid size-36 shrink-0 place-items-center rounded-full',
              roles.isPending && 'animate-pulse',
            )}
            style={donut}
            aria-hidden
          >
            <span className="grid size-24 place-items-center content-center rounded-full bg-card text-center">
              <b className="text-2xl">{roles.isPending ? '…' : sum}</b>
              <span className="text-[0.6875rem] text-muted-foreground">tài khoản</span>
            </span>
          </div>
          <ul className="grid min-w-44 flex-1 gap-2.5">
            {roles.data.map((r) => (
              <li key={r.role} className="flex items-center gap-2.5 text-sm">
                <span
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{ background: ROLE_COLOR[r.role] }}
                  aria-hidden
                />
                <Link
                  to={`${ROUTES.users}?role=${r.role}`}
                  className="flex-1 text-fg-2 hover:text-foreground hover:underline"
                >
                  {ROLE_LABELS[r.role]}
                </Link>
                <b>{r.count ?? '…'}</b>
                <span className="w-10 text-right text-xs text-muted-foreground">
                  {r.count != null && sum > 0 ? `${Math.round((r.count / sum) * 100)}%` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function RecentAuditCard() {
  const recent = useRecentAudit(30);
  // Đăng nhập / đăng xuất đã có ở biểu đồ — ở đây chỉ còn thao tác quản trị, nội dung, đào tạo.
  const rows = (recent.data ?? []).filter((e) => e.action !== 'LOGIN' && e.action !== 'LOGOUT').slice(0, 6);

  return (
    <section aria-labelledby="audit-title" className={cn(card, 'grid content-start gap-2')}>
      <CardTitle id="audit-title" to={ROUTES.auditLogs} link="Nhật ký">
        Thao tác gần đây
      </CardTitle>
      {recent.isError ? (
        <StateBox tone="error">{describeApiError(recent.error)}</StateBox>
      ) : rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {recent.isPending ? 'Đang tải…' : 'Chưa có thao tác nào trong 7 ngày qua.'}
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((e) => (
            <li key={e.id} className="flex items-start gap-4 py-3">
              <span className="w-32 shrink-0 font-mono text-xs text-muted-foreground">
                {formatDateTime(e.at)}
              </span>
              <span className="grid min-w-0 flex-1 gap-0.5 text-sm">
                <span className="font-semibold">{ACTION_LABELS[e.action]}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {e.username ?? 'Hệ thống'} · {TARGET_LABELS[e.targetType] ?? e.targetType}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
