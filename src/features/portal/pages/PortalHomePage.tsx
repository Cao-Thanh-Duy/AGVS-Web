import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { ROLE_LABELS, useCurrentUser } from '@/features/auth';
import { ROUTES } from '@/shared/constants/routes';

import { PageHeader } from '../components/PageHeader';
import { navForRole } from '../navigation';

/** W-02 khung tạm: lối tắt theo vai trò. Số liệu dashboard làm ở WEB-02 (#25) / WEB-12. */
export function PortalHomePage() {
  const user = useCurrentUser();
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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
