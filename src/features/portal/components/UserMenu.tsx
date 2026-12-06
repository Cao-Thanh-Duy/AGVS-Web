import { KeyRound, LogOut, Moon, Sun, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PASSWORD_SECTION_ID, ROLE_LABELS, useCurrentUser } from '@/features/auth';
import { ROUTES } from '@/shared/constants/routes';

import { usePortalTheme } from '@/shared/hooks/portalTheme';

/** "Nguyễn Văn An" → "NA" (chữ đầu họ + chữ đầu tên). */
function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase() || '?';
}

interface UserMenuProps {
  onLogout: () => void;
}

/** Ảnh đại diện góc trên phải: hồ sơ, đổi mật khẩu, giao diện sáng / tối, đăng xuất (3.2.2). */
export function UserMenu({ onLogout }: UserMenuProps) {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const { theme, toggle } = usePortalTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Tài khoản: ${user.fullName}`}
        className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground ring-1 ring-border ring-offset-2 ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {initials(user.fullName)}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="grid gap-0.5 py-2">
          <span className="truncate font-semibold">{user.fullName}</span>
          <span className="truncate text-xs font-normal text-muted-foreground">
            <span className="font-mono">{user.username}</span> · {ROLE_LABELS[user.role]}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void navigate(ROUTES.profile)}>
          <UserRound aria-hidden /> Hồ sơ của tôi
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void navigate(`${ROUTES.profile}#${PASSWORD_SECTION_ID}`)}>
          <KeyRound aria-hidden /> Đổi mật khẩu
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={toggle}>
          {theme === 'dark' ? <Sun aria-hidden /> : <Moon aria-hidden />}
          {theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onLogout}>
          <LogOut aria-hidden /> Đăng xuất
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
