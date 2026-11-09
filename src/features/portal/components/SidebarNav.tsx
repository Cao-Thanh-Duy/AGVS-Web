import { NavLink } from 'react-router';

import { useCurrentUser } from '@/features/auth';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';

import { navForRole } from '../navigation';

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const user = useCurrentUser();
  const groups = navForRole(user.role);

  return (
    <nav aria-label="Menu Portal" className="grid gap-5">
      {groups.map((group) => (
        <div key={group.label ?? 'main'} className="grid gap-1">
          {group.label ? (
            <p className="px-3 pb-1 text-[0.6875rem] font-semibold tracking-widest text-muted-foreground uppercase">
              {group.label}
            </p>
          ) : null}
          {group.items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === ROUTES.portal}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-input/70',
                )
              }
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              {label}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}
