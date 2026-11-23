import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { ROLE_LABELS, useCurrentUser } from '@/features/auth';
import { ROUTES } from '@/shared/constants/routes';

import { StateBox } from '@/shared/components/StateBox';
import { describeApiError } from '@/shared/utils/apiErrors';
import { formatDateTime } from '@/shared/utils/format';

import { useDashboard } from '../api/dashboardApi';
import { PageHeader } from '../components/PageHeader';
import { DASHBOARD_TILES } from '../dashboardTiles';
import { navForRole } from '../navigation';

import { AdminDashboard } from './AdminDashboard';

/** W-02 Tổng quan theo vai trò: ô số liệu từ GET /dashboard + lối tắt tới màn hình được phép. */
export function PortalHomePage() {
  const user = useCurrentUser();
  return user.role === 'ADMIN' ? <AdminDashboard /> : <StaffHome />;
}

/** W-02 của Training Manager / Instructor (sẽ làm lại theo thiết kế mới ở bước sau). */
function StaffHome() {
  const user = useCurrentUser();
  const dashboard = useDashboard();
  const tiles = user.role === 'TRAINEE' ? [] : DASHBOARD_TILES[user.role];
  const returned = dashboard.data?.myReturnedCount ?? 0;
  const recent = dashboard.data?.recentSessions ?? [];
  const shortcuts = navForRole(user.role)
    .flatMap((g) => g.items)
    .filter((i) => i.to !== ROUTES.portal);

  return (
    <>
      <PageHeader
        screen="W-02"
        title={`Xin chào, ${user.fullName}`}
        description={`Bạn đang đăng nhập với vai trò ${ROLE_LABELS[user.role]}.`}
      />
      <section aria-labelledby="stats-title" className="mb-8">
        <h2 id="stats-title" className="sr-only">
          Số liệu
        </h2>
        <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {tiles.map((t) => (
            <div key={t.key} className="rounded-lg border border-border bg-background p-4 sm:p-5">
              <dt className="text-sm text-muted-foreground">{t.label}</dt>
              <dd className="mt-2 font-mono text-2xl font-semibold sm:text-3xl">
                {dashboard.data?.[t.key] ?? '—'}
              </dd>
            </div>
          ))}
        </dl>
        {dashboard.isError ? (
          <div className="mt-3">
            <StateBox tone="error">{describeApiError(dashboard.error)}</StateBox>
          </div>
        ) : null}
        {returned > 0 ? (
          <p role="status" className="mt-3 rounded-md border border-brand/40 bg-brand/5 px-3 py-2 text-sm">
            Bạn có {returned} bài tập bị trả lại.{' '}
            <Link to={ROUTES.exercises} className="font-medium underline underline-offset-2">
              Mở danh sách bài tập
            </Link>{' '}
            để xem lý do và sửa. {/* MSG-52 */}
          </p>
        ) : null}
      </section>

      {recent.length > 0 ? (
        <section aria-labelledby="recent-title" className="mb-8">
          <h2 id="recent-title" className="mb-3 text-sm font-semibold">
            Phiên tập gần đây
          </h2>
          <ul className="divide-y rounded-lg border">
            {recent.map((r) => (
              <li
                key={r.sessionId}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
              >
                <div className="grid gap-0.5">
                  <span className="font-medium">{r.exerciseName ?? r.scenarioCode ?? 'Phiên tập'}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.traineeUsername} · {formatDateTime(r.startedAt)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono">{r.score ?? '—'}</span>
                  <Link
                    to={`${ROUTES.results}/sessions/${r.sessionId}`}
                    className="font-medium underline underline-offset-2"
                  >
                    Xem
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <h2 className="mb-3 text-sm font-semibold">Chức năng của bạn</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        {shortcuts.map(({ to, label, screen, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="group rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Card className="h-full transition-colors group-hover:border-foreground/30">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Icon className="size-5 text-brand" aria-hidden />
                  <span className="font-mono text-xs text-muted-foreground">{screen}</span>
                </div>
                <CardTitle className="flex items-center gap-2 text-base">
                  {label}
                  <ArrowRight
                    className="size-4 opacity-0 transition-opacity group-hover:opacity-100"
                    aria-hidden
                  />
                </CardTitle>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
