import '@/shared/styles/portal.css';

import { Outlet } from 'react-router';

import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/features/auth';

import { usePortalDocumentClass } from '../hooks/usePortalDocumentClass';

/** Gốc chung của /login và /portal/*: nạp CSS Portal (chunk lazy) + phiên đăng nhập + vùng toast. */
export function PortalRoot() {
  usePortalDocumentClass();
  return (
    <AuthProvider>
      <Outlet />
      <Toaster />
    </AuthProvider>
  );
}
