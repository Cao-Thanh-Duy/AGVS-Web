import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

import { ROUTES } from '@/shared/constants/routes';

import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types';

import { FullPageSpinner } from './FullPageSpinner';
import { NoAccess } from './NoAccess';

interface RequireAuthProps {
  children: ReactNode;
  /** Bỏ trống: mọi vai trò Portal. Có: chỉ các vai trò này (UI chỉ ẩn / hiện — Backend mới kiểm quyền, BR-12). */
  roles?: readonly UserRole[];
}

/** Chặn route Portal: chưa đăng nhập → /login (nhớ trang đang mở), sai vai trò → trang không có quyền (MSG-30). */
export function RequireAuth({ children, roles }: RequireAuthProps) {
  const { state } = useAuth();
  const location = useLocation();

  if (state.status === 'checking') return <FullPageSpinner />;
  if (state.status === 'anonymous') {
    return <Navigate to={ROUTES.login} replace state={{ from: location.pathname + location.search }} />;
  }
  if (roles && !roles.includes(state.user.role)) return <NoAccess />;
  return children;
}
