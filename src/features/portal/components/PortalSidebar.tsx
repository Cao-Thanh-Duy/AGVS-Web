import { ChevronsLeft, ChevronsRight, House, LogOut, type LucideIcon } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router';

import { useCurrentUser } from '@/features/auth';
import { SimulationLogo } from '@/shared/components/BrandLogos';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';

import { matchNavItem, navForRole, type NavItem } from '../navigation';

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
 * Thanh bên Portal: một mục mỗi nhóm tính năng; nhóm đang mở hiện các màn con nối bằng thanh dọc.
 * Thu gọn chỉ còn biểu tượng (tên hiện qua title + aria-label).
 */
export function PortalSidebar({ collapsed, onToggle, onNavigate, onLogout }: PortalSidebarProps) {
  const user = useCurrentUser();
  const { pathname } = useLocation();
  const groups = navForRole(user.role);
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

      <nav aria-label="Menu Portal" className="grid gap-1.5">
        {groups.map((group) =>
          group.label === null ? (
            group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={({ isActive }) => rowClass(isActive, collapsed)}
              >
                {({ isActive }) => (
                  <>
                    <RowIcon icon={item.icon} active={isActive} />
                    {collapsed ? null : <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            ))
          ) : (
            <SidebarGroup
              key={group.key}
              label={group.label}
              icon={group.icon ?? group.items[0]!.icon}
              items={group.items}
              current={current}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ),
        )}
      </nav>

      <div className="flex-1" />
      <div className="grid gap-1 border-t border-border pt-3">
        <Link
          to={ROUTES.home}
          title={collapsed ? 'Trang chủ AGVS' : undefined}
          aria-label={collapsed ? 'Trang chủ AGVS' : undefined}
          className={rowClass(false, collapsed)}
        >
          <RowIcon icon={House} active={false} className="bg-sidebar-item text-foreground" />
          {collapsed ? null : <span>Trang chủ</span>}
        </Link>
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

interface SidebarGroupProps {
  label: string;
  icon: LucideIcon;
  items: readonly NavItem[];
  current: NavItem | undefined;
  collapsed: boolean;
  onNavigate?: () => void;
}

function SidebarGroup({ label, icon, items, current, collapsed, onNavigate }: SidebarGroupProps) {
  const active = !!current && items.includes(current);
  const first = items[0]!;

  return (
    <div>
      <Link
        to={first.to}
        onClick={onNavigate}
        title={collapsed ? label : undefined}
        aria-label={collapsed ? label : undefined}
        aria-current={active && current === first ? 'page' : undefined}
        className={rowClass(active, collapsed)}
      >
        <RowIcon icon={icon} active={active} />
        {collapsed ? null : <span className="truncate">{label}</span>}
      </Link>
      {active && !collapsed ? (
        <ul className="grid gap-0.5 pt-0.5 pb-1.5 pl-14">
          {items.map((item, i) => {
            const on = item === current;
            const last = i === items.length - 1;
            return (
              <li key={item.to} className="relative">
                {/* Thanh dọc liền + nhánh vuông góc tới từng màn con */}
                <span
                  aria-hidden
                  className={cn(
                    'absolute -left-7 w-0 border-l-2 border-tree',
                    i === 0 ? '-top-1.5' : '-top-0.5',
                    last ? 'h-[calc(50%+3px)]' : 'bottom-0',
                  )}
                />
                <span
                  aria-hidden
                  className={cn(
                    'absolute top-[calc(50%-1px)] -left-7 w-[1.375rem] border-t-2',
                    on ? 'border-foreground' : 'border-tree',
                  )}
                />
                <NavLink
                  to={item.to}
                  onClick={onNavigate}
                  className={cn(
                    'block rounded-full px-3.5 py-2 text-[0.8125rem] outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    on
                      ? 'bg-sidebar-item font-semibold text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {item.label}
                </NavLink>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
