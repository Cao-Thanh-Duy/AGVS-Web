import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { ROLE_LABELS, useCurrentUser } from '@/features/auth';
import { ROUTES } from '@/shared/constants/routes';

import { PageHeader } from '../components/PageHeader';
import { DASHBOARD_TILES } from '../dashboardTiles';
import { navForRole } from '../navigation';

/** W-02 Tổng quan theo vai trò: ô số liệu (khung — số lấy từ GET /dashboard ở WEB-12) + lối tắt tới màn hình được phép. */
export function PortalHomePage() {
  const user = useCurrentUser();
  const tiles = user.role === 'TRAINEE' ? [] : DASHBOARD_TILES[user.role];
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
              {/* WEB-12 thay "—" bằng số từ GET /dashboard */}
              <dd className="mt-2 font-mono text-2xl font-semibold sm:text-3xl" aria-label="Chưa có số liệu">
                —
              </dd>
            </div>
          ))}
        </dl>
      </section>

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
