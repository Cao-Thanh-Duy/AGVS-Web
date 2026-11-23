import { Menu, Moon, Plus, Search, Sun, Upload } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';

import { useCurrentUser } from '@/features/auth';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';

import { usePortalTheme } from '@/shared/hooks/portalTheme';
import { matchNavItem, navForRole, type NavItem } from '../navigation';

import { UserMenu } from './UserMenu';

interface PortalTopBarProps {
  onOpenMenu: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
}

const circle =
  'grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-muted text-foreground outline-none hover:bg-input focus-visible:ring-2 focus-visible:ring-ring';

/**
 * Thanh trên Portal: tìm màn hình, các màn của nhóm đang mở (thanh ngang), việc chính theo vai trò,
 * nút sáng / tối, menu tài khoản. Ô tìm chỉ tìm màn hình được phép — Portal chưa có API tìm kiếm chung.
 */
export function PortalTopBar({ onOpenMenu, onOpenProfile, onLogout }: PortalTopBarProps) {
  const user = useCurrentUser();
  const { theme, toggle } = usePortalTheme();
  const { pathname } = useLocation();
  const groups = navForRole(user.role);
  const items = groups.flatMap((g) => g.items);
  const current = matchNavItem(pathname, items);
  const group = groups.find((g) => current && g.items.includes(current));
  const tabs = group && group.label !== null && group.items.length > 1 ? group.items : [];

  return (
    <header className="sticky top-0 z-30 flex items-center gap-2 bg-background/95 sm:gap-3 px-4 py-4 backdrop-blur lg:px-7 lg:py-5">
      <button type="button" onClick={onOpenMenu} aria-label="Mở menu" className={cn(circle, 'lg:hidden')}>
        <Menu className="size-5" aria-hidden />
      </button>
      <ScreenSearch items={items} />
      {tabs.length > 0 ? (
        <nav
          aria-label={group?.label ?? undefined}
          className="hidden items-center gap-0.5 rounded-full bg-muted p-1 md:flex"
        >
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              className={({ isActive }) =>
                cn(
                  'inline-flex h-10 items-center rounded-full px-4 text-[0.8125rem] font-semibold whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive || t === current
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )
              }
            >
              {t.label}
            </NavLink>
          ))}
        </nav>
      ) : null}
      <div className="hidden flex-1 sm:block" />
      {user.role === 'ADMIN' ? (
        <Link
          to={`${ROUTES.releases}?upload=1`}
          className="hidden h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
        >
          <Upload className="size-4" aria-hidden /> Phát hành bản mới
        </Link>
      ) : (
        <Link
          to={`${ROUTES.exercises}/new`}
          className="hidden h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
        >
          <Plus className="size-4" aria-hidden /> Soạn bài mới
        </Link>
      )}
      <button
        type="button"
        onClick={toggle}
        className={circle}
        aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
        title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
      >
        {theme === 'dark' ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
      </button>
      <UserMenu onOpenProfile={onOpenProfile} onLogout={onLogout} />
    </header>
  );
}

/** Tìm nhanh một màn hình theo tên hoặc mã (W-xx); Enter mở kết quả đầu. */
function ScreenSearch({ items }: { items: readonly NavItem[] }) {
  const navigate = useNavigate();
  const listId = useId();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const norm = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/đ/g, 'd')
      .toLowerCase();
  const hits = q.trim() ? items.filter((i) => norm(`${i.label} ${i.screen}`).includes(norm(q.trim()))) : [];

  const go = (item: NavItem) => {
    setQ('');
    setOpen(false);
    void navigate(item.to);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && hits[0]) go(hits[0]);
    if (e.key === 'Escape') {
      setQ('');
      setOpen(false);
    }
  };

  return (
    <div className="relative min-w-0 flex-1 sm:w-80 sm:flex-none">
      <label className="flex h-12 items-center gap-2.5 rounded-full bg-muted px-4 text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
        <Search className="size-[1.125rem] shrink-0" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKey}
          placeholder="Tìm màn hình…"
          aria-label="Tìm màn hình"
          aria-controls={listId}
          aria-expanded={open && hits.length > 0}
          role="combobox"
          aria-autocomplete="list"
          className="min-w-0 flex-1 bg-transparent text-sm font-medium text-foreground outline-none"
        />
      </label>
      {open && q.trim() ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-14 left-0 z-40 grid w-full min-w-64 gap-0.5 rounded-2xl border border-border bg-popover p-1.5 shadow-lg"
        >
          {hits.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">Không có màn hình nào khớp.</li>
          ) : (
            hits.map((i) => (
              <li key={i.to} role="option" aria-selected={false}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(i)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  <i.icon className="size-4 text-muted-foreground" aria-hidden />
                  <span className="flex-1">{i.label}</span>
                  <span className="font-mono text-xs text-muted-foreground">{i.screen}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
