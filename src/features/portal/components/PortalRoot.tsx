import '@/shared/styles/portal.css';

import { Outlet } from 'react-router';

import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/features/auth';

import { usePortalDocumentClass } from '../hooks/usePortalDocumentClass';

import { PortalThemeProvider } from './PortalThemeProvider';

/** Gốc chung của /login và /portal/*: nạp CSS Portal (chunk lazy) + giao diện sáng / tối + phiên đăng nhập + toast. */
export function PortalRoot() {
  usePortalDocumentClass();
  return (
    <PortalThemeProvider>
      <AuthProvider>
        <Outlet />
        <Toaster />
      </AuthProvider>
    </PortalThemeProvider>
  );
}
