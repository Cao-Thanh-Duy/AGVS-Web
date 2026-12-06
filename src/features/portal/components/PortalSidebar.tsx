import {
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  House,
  LogOut,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { Link, useLocation } from 'react-router';

import { useCurrentUser } from '@/features/auth';
import { SimulationLogo } from '@/shared/components/BrandLogos';
import { ROUTES, siteHref } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';

import { useDashboard } from '../api/dashboardApi';
import { matchNavItem, navForRole } from '../navigation';

interface PortalSidebarProps {
  collapsed: boolean;
  /** Không truyền thì ẩn nút thu gọn (ngăn kéo trên màn hình nhỏ luôn mở rộng). */
  onToggle?: () => void;
  onNavigate?: () => void;
  onLogout: () => void;
}

function rowClass(active: boolean, collapsed: boolean) {
  return cn(
    'flex items-center gap-3 rounded-full p-1.5 text-sm font-semibold transition-colors outline-none hover:bg-sidebar-item focus-visible:ring-2 focus-visible:ring-ring',
    collapsed && 'justify-center',
    active ? 'text-foreground' : 'text-muted-foreground',
  );
}

function RowIcon({
  icon: Icon,
  active,
  className,
}: {
  icon: LucideIcon;
  active: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full',
        active && 'bg-primary text-primary-foreground',
        className,
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

/**
 * Thanh bên Portal: nhóm có tiêu đề chữ hoa, mọi màn luôn hiện; màn đang mở là viên sáng có bóng, biểu tượng trong vòng mực.
 * Thu gọn chỉ còn biểu tượng (tên hiện qua title + aria-label), nhóm ngăn bằng vạch mảnh. Dưới cùng: Hồ sơ, Trang giới thiệu (mở landing ở tab mới), Đăng xuất.
 */
export function PortalSidebar({ collapsed, onToggle, onNavigate, onLogout }: PortalSidebarProps) {
  const user = useCurrentUser();
  const { pathname } = useLocation();
  const profileOn = pathname === ROUTES.profile;
  const groups = navForRole(user.role);
  // số bài chờ duyệt cạnh mục Duyệt bài tập (chỉ Training Manager có số này)
  const dashboard = useDashboard();
  const pendingReviews = user.role === 'TRAINING_MANAGER' ? (dashboard.data?.pendingReviewCount ?? 0) : 0;
  const current = matchNavItem(
    pathname,
    groups.flatMap((g) => g.items),
  );

  return (
    <div className="flex h-full flex-col gap-1.5">
      <div className={cn('flex items-center gap-2.5 pb-5', collapsed ? 'flex-col' : 'pl-1.5')}>
        <Link
          to={ROUTES.portal}
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="AGVS Portal, về tổng quan"
        >
          <span className="grid size-11 shrink-0 place-items-center">
            <SimulationLogo className="size-8" />
          </span>
          {collapsed ? null : <span className="truncate text-base font-extrabold">AGVS Portal</span>}
        </Link>
        {onToggle ? (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            aria-expanded={!collapsed}
            className="ml-auto grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl bg-sidebar-item outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring"
          >
            {collapsed ? (
              <ChevronsRight className="size-4" aria-hidden />
            ) : (
              <ChevronsLeft className="size-4" aria-hidden />
            )}
          </button>
        ) : null}
      </div>

      <nav aria-label="Menu Portal" className="grid">
        {groups.map((group, gi) => (
          <section key={group.key} aria-label={group.label ?? 'Tổng quan'} className="grid gap-0.5">
            {collapsed ? (
              gi === 0 ? null : (
                <span aria-hidden className="mx-auto my-2 h-px w-8 bg-border" />
              )
            ) : (
              <h2
                className={cn(
                  'px-3 pb-1.5 text-[11px] font-bold tracking-[0.08em] text-muted-foreground uppercase',
                  gi === 0 ? 'pt-0' : 'pt-5',
                )}
              >
                {group.label ?? 'Tổng quan'}
              </h2>
            )}
            {group.items.map((item) => {
              const on = item === current;
              const badge = item.to === ROUTES.reviews ? pendingReviews : 0;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  aria-current={on ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                  aria-label={
                    collapsed ? (badge > 0 ? `${item.label}, ${badge} chờ` : item.label) : undefined
                  }
                  className={cn(
                    'relative flex items-center gap-3 rounded-full text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    collapsed ? 'justify-center p-1.5' : 'py-1 pr-3 pl-1',
                    on
                      ? 'bg-sidebar-item font-semibold text-foreground shadow-sm'
                      : 'font-medium text-muted-foreground hover:bg-sidebar-item/60 hover:text-foreground',
                  )}
                >
                  <span
                    className={cn(
                      'grid shrink-0 place-items-center rounded-full',
                      collapsed ? 'size-10' : 'size-9',
                      on && 'bg-primary text-primary-foreground',
                    )}
                  >
                    <item.icon className="size-[1.125rem]" aria-hidden />
                  </span>
                  {collapsed ? null : <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                  {badge > 0 ? (
                    <span
                      className={cn(
                        'grid min-w-6 place-items-center rounded-full bg-brand/12 px-1.5 text-[11px] leading-5 font-semibold text-brand tabular-nums',
                        collapsed && 'absolute top-0 right-0 min-w-5 bg-brand px-1 text-white',
                      )}
                    >
                      {badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </section>
        ))}
      </nav>

      <div className="flex-1" />
      <div className="grid gap-1 border-t border-border pt-3">
        <Link
          to={ROUTES.profile}
          onClick={onNavigate}
          aria-current={profileOn ? 'page' : undefined}
          title={collapsed ? 'Hồ sơ của tôi' : undefined}
          aria-label={collapsed ? 'Hồ sơ của tôi' : undefined}
          className={cn(rowClass(profileOn, collapsed), profileOn && 'bg-sidebar-item shadow-sm')}
        >
          <RowIcon
            icon={UserRound}
            active={profileOn}
            className={profileOn ? undefined : 'bg-sidebar-item text-foreground'}
          />
          {collapsed ? null : (
            <span className="grid min-w-0">
              <span>Hồ sơ</span>
              <span className="truncate text-xs font-normal text-muted-foreground">{user.fullName}</span>
            </span>
          )}
        </Link>
        {/* Landing ở tên miền khác Portal: mở tab mới để tab Portal (và phiên đăng nhập) vẫn còn, đóng tab là quay lại */}
        <a
          href={siteHref()}
          target="_blank"
          rel="noopener noreferrer"
          title={collapsed ? 'Trang giới thiệu AGVS (mở tab mới)' : 'Mở ở tab mới'}
          aria-label={collapsed ? 'Trang giới thiệu AGVS (mở tab mới)' : undefined}
          className={rowClass(false, collapsed)}
        >
          <RowIcon icon={House} active={false} className="bg-sidebar-item text-foreground" />
          {collapsed ? null : (
            <span className="inline-flex items-center gap-1.5">
              Trang giới thiệu
              <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden />
              <span className="sr-only">(mở tab mới)</span>
            </span>
          )}
        </a>
        <button
          type="button"
          onClick={onLogout}
          title={collapsed ? 'Đăng xuất' : undefined}
          aria-label={collapsed ? 'Đăng xuất' : undefined}
          className={cn(rowClass(false, collapsed), 'w-full cursor-pointer text-left')}
        >
          <RowIcon icon={LogOut} active={false} className="bg-sidebar-item text-destructive" />
          {collapsed ? null : <span>Đăng xuất</span>}
        </button>
      </div>
    </div>
  );
}
