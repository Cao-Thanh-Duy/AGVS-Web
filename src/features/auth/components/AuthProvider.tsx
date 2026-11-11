import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { onSessionExpired } from '@/api/client';

import * as authApi from '../api/authApi';
import { AuthContext, type AuthContextValue } from '../hooks/authContext';
import { PORTAL_ROLES, type AuthState, type UserProfile } from '../types';
import { RoleNotAllowedError } from '../utils/authErrors';

const canUsePortal = (user: UserProfile) => (PORTAL_ROLES as readonly string[]).includes(user.role);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ status: 'checking', user: null });

  const signOutLocally = useCallback(
    (reason: 'expired' | 'roleNotAllowed' | 'loggedOut') => {
      queryClient.clear(); // không để dữ liệu của người trước lộ cho người đăng nhập sau
      setState({ status: 'anonymous', user: null, reason });
    },
    [queryClient],
  );

  // Tải lại trang: thử khôi phục phiên bằng cookie agvs_rt. refreshSession gộp lời gọi trùng nên StrictMode an toàn.
  useEffect(() => {
    let active = true;
    authApi
      .restoreSession()
      .then(async ({ user }) => {
        if (!active) return;
        if (canUsePortal(user)) {
          setState({ status: 'authenticated', user });
        } else {
          await authApi.logout().catch(() => undefined);
          signOutLocally('roleNotAllowed');
        }
      })
      .catch(() => {
        if (active) setState({ status: 'anonymous', user: null });
      });
    return () => {
      active = false;
    };
  }, [signOutLocally]);

  // Refresh hỏng giữa chừng (quá 8 giờ, bị thu hồi, đổi mật khẩu ở nơi khác) → về trang đăng nhập với MSG-21
  useEffect(() => {
    onSessionExpired(() => signOutLocally('expired'));
    return () => onSessionExpired(null);
  }, [signOutLocally]);

  const login = useCallback<AuthContextValue['login']>(
    async (body) => {
      const { user } = await authApi.login(body);
      if (!canUsePortal(user)) {
        await authApi.logout().catch(() => undefined);
        throw new RoleNotAllowedError();
      }
      queryClient.clear();
      setState({ status: 'authenticated', user });
      return user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    // Lỗi mạng khi đăng xuất vẫn xoá phiên ở máy này; cookie sẽ hết hạn theo phiên 8 giờ
    await authApi.logout().catch(() => undefined);
    signOutLocally('loggedOut');
  }, [signOutLocally]);

  const changePassword = useCallback<AuthContextValue['changePassword']>(async (body) => {
    const { user } = await authApi.changePassword(body);
    setState({ status: 'authenticated', user });
  }, []);

  const value = useMemo(
    () => ({ state, login, logout, changePassword }),
    [state, login, logout, changePassword],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}
