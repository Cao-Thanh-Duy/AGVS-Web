import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, Outlet } from 'react-router';

import { Button } from '@/components/ui/button';
import { ProfileDialog } from '@/features/auth';
import { SimulationLogo } from '@/shared/components/BrandLogos';
import { ROUTES } from '@/shared/constants/routes';

import { SidebarNav } from './SidebarNav';
import { UserMenu } from './UserMenu';

function Brand() {
  return (
    <Link to={ROUTES.portal} className="flex items-center gap-2 px-3 font-semibold">
      <SimulationLogo className="size-6 text-brand" />
      AGVS Portal
    </Link>
  );
}

/** Khung Portal: sidebar theo vai trò (≥ lg), ngăn kéo menu trên màn hình nhỏ, header có hồ sơ + đăng xuất. */
export function PortalLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        href="#portal-main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Bỏ qua, tới nội dung chính
      </a>

      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r border-border bg-sidebar px-3 py-5 lg:flex">
        <Brand />
        <SidebarNav />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-2 lg:hidden">
            <DialogPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
              <DialogPrimitive.Trigger asChild>
                <Button variant="ghost" size="icon" aria-label="Mở menu">
                  <Menu />
                </Button>
              </DialogPrimitive.Trigger>
              <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40" />
                <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col gap-6 overflow-y-auto bg-sidebar px-3 py-5 shadow-lg outline-none">
                  <div className="flex items-center justify-between">
                    <DialogPrimitive.Title asChild>
                      <div>
                        <Brand />
                      </div>
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Close asChild>
                      <Button variant="ghost" size="icon" aria-label="Đóng menu">
                        <X />
                      </Button>
                    </DialogPrimitive.Close>
                  </div>
                  <DialogPrimitive.Description className="sr-only">
                    Các chức năng theo vai trò của bạn
                  </DialogPrimitive.Description>
                  <SidebarNav onNavigate={() => setMenuOpen(false)} />
                </DialogPrimitive.Content>
              </DialogPrimitive.Portal>
            </DialogPrimitive.Root>
            <Brand />
          </div>
          <div className="hidden lg:block" />
          <UserMenu onOpenProfile={() => setProfileOpen(true)} />
        </header>

        <main id="portal-main" className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>

      {/* Tài khoản mustChangePassword: ProfileDialog tự mở và không đóng được (BR-05, MSG-20) */}
      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />
    </div>
  );
}
