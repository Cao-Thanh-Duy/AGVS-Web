import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useState } from 'react';
import { Navigate, Outlet, useLocation, useMatch } from 'react-router';

import { useAuth, useCurrentUser } from '@/features/auth';
import { ROUTES } from '@/shared/constants/routes';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { cn } from '@/shared/utils/cn';

import { readPref, writePref } from '@/shared/hooks/portalTheme';

import { PortalSidebar } from './PortalSidebar';
import { PortalTopBar } from './PortalTopBar';

const COLLAPSE_KEY = 'agvs.portal.sidebarCollapsed';

/**
 * Khung Portal (WEB-PORTAL-V2): thanh bên ngà thu gọn / mở rộng (≥ lg, nhớ trên máy), ngăn kéo trên màn hình nhỏ,
 * thanh trên có tìm màn hình, các màn của nhóm, việc chính, sáng / tối và menu tài khoản.
 */
export function PortalLayout() {
  const { logout } = useAuth();
  const user = useCurrentUser();
  const { pathname } = useLocation();
  const [preferred, setPreferred] = useState(() => readPref(COLLAPSE_KEY) === '1');
  // Màn soạn model 3D cần bề ngang: vào thì tự thu, mở lại được, thoát ra thì về như đã chọn
  const wide = useMatch(`${ROUTES.vehicles}/:id`) !== null;
  const [opened, setOpened] = useState<string | null>(null);
  const collapsed = wide ? opened !== pathname : preferred;
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  function toggleCollapsed() {
    if (wide) return setOpened(collapsed ? pathname : null);
    writePref(COLLAPSE_KEY, collapsed ? '0' : '1');
    setPreferred(!collapsed);
  }
  const askLogout = () => {
    setMenuOpen(false);
    setLogoutOpen(true);
  };

  return (
    <div
      className={cn(
        'min-h-dvh bg-background text-foreground transition-[grid-template-columns] duration-300 lg:grid',
        collapsed ? 'lg:grid-cols-[5.25rem_1fr]' : 'lg:grid-cols-[16rem_1fr]',
      )}
    >
      <a
        href="#portal-main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Bỏ qua, tới nội dung chính
      </a>

      <aside
        className={cn(
          'sticky top-0 hidden h-dvh overflow-x-hidden overflow-y-auto [scrollbar-width:thin] border-r border-border bg-sidebar py-5 lg:block',
          collapsed ? 'px-5 [scrollbar-width:none]' : 'px-4',
        )}
      >
        <PortalSidebar collapsed={collapsed} onToggle={toggleCollapsed} onLogout={askLogout} />
      </aside>

      <DialogPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 lg:hidden" />
          <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] overflow-y-auto bg-sidebar px-4 py-5 text-foreground shadow-lg outline-none lg:hidden">
            <DialogPrimitive.Title className="sr-only">Menu Portal</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Các chức năng theo vai trò của bạn
            </DialogPrimitive.Description>
            <DialogPrimitive.Close
              aria-label="Đóng menu"
              className="absolute top-6 right-4 grid size-9 cursor-pointer place-items-center rounded-xl bg-sidebar-item"
            >
              <X className="size-4" aria-hidden />
            </DialogPrimitive.Close>
            <PortalSidebar collapsed={false} onNavigate={() => setMenuOpen(false)} onLogout={askLogout} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className="flex min-w-0 flex-col">
        <PortalTopBar onOpenMenu={() => setMenuOpen(true)} onLogout={askLogout} />
        <main id="portal-main" className="flex-1 px-4 pb-8 lg:px-7">
          {/* BR-05 / MSG-20: tài khoản phải đổi mật khẩu thì mọi màn khác chuyển về trang Hồ sơ cho tới khi đổi xong */}
          {user.mustChangePassword && pathname !== ROUTES.profile ? (
            <Navigate to={ROUTES.profile} replace />
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Đăng xuất khỏi Portal?"
        description="Phiên làm việc trên trình duyệt này sẽ kết thúc. Bạn cần đăng nhập lại để tiếp tục."
        confirmLabel="Đăng xuất"
        destructive
        onConfirm={() => logout()}
      />
    </div>
  );
}
