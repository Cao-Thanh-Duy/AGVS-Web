import '@/shared/styles/portal.css';

import { Outlet } from 'react-router';

import { AuthProvider } from '@/features/auth';

import { usePortalDocumentClass } from '../hooks/usePortalDocumentClass';

/** Gốc chung của /login và /portal/*: nạp CSS Portal (chunk lazy) + phiên đăng nhập. */
export function PortalRoot() {
  usePortalDocumentClass();
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}
