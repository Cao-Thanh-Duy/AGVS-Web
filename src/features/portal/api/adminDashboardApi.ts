import { useQueries, useQuery } from '@tanstack/react-query';

import { http } from '@/api/client';
import type { AuditLogPageData } from '@/features/audit';
import type { UserRole } from '@/features/auth';
import type { Schema } from '@/types/api';

type PageMeta = Schema<'PageMeta'>;

export const adminDashboardKeys = {
  logins: (day: string) => ['dashboard', 'admin', 'logins', day] as const,
  roleCount: (role: UserRole) => ['dashboard', 'admin', 'role', role] as const,
  inactive: ['dashboard', 'admin', 'inactive'] as const,
  recentAudit: ['dashboard', 'admin', 'recent-audit'] as const,
};

/** Đầu ngày theo giờ máy, lùi `back` ngày so với hôm nay. */
function dayStart(back: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - back);
  return d;
}

export interface DayCount {
  day: Date;
  count: number | undefined;
}

/**
 * Lượt đăng nhập (audit LOGIN, cả Launcher lẫn Portal) của `days` ngày gần nhất, mỗi ngày một truy vấn pageSize = 1
 * để lấy `total`. Hợp đồng chưa có API thống kê theo ngày — xem 03_PROGRESS "Cần chốt với Backend".
 */
export function useDailyLogins(days = 14) {
  const ranges = Array.from({ length: days }, (_, i) => {
    const from = dayStart(days - 1 - i);
    const to = new Date(from);
    to.setDate(to.getDate() + 1);
    to.setMilliseconds(-1);
    return { from, to };
  });
  return useQueries({
    queries: ranges.map(({ from, to }) => ({
      queryKey: adminDashboardKeys.logins(from.toISOString()),
      queryFn: async () =>
        (
          await http.get<AuditLogPageData>('/audit-logs', {
            params: { action: 'LOGIN', from: from.toISOString(), to: to.toISOString(), page: 1, pageSize: 1 },
          })
        ).data.total,
      staleTime: 60_000,
    })),
    combine: (results) => ({
      data: results.map((r, i): DayCount => ({ day: ranges[i]!.from, count: r.data })),
      isPending: results.some((r) => r.isPending),
      error: results.find((r) => r.error)?.error ?? null,
    }),
  });
}

async function countUsers(params: Record<string, string>): Promise<number> {
  return (await http.get<PageMeta>('/users', { params: { ...params, page: 1, pageSize: 1 } })).data.total;
}

const ROLES: readonly UserRole[] = ['TRAINEE', 'INSTRUCTOR', 'TRAINING_MANAGER', 'ADMIN'];

/** Số tài khoản theo vai trò (mọi trạng thái), đếm qua `total` của GET /users. */
export function useUsersByRole() {
  return useQueries({
    queries: ROLES.map((role) => ({
      queryKey: adminDashboardKeys.roleCount(role),
      queryFn: () => countUsers({ role }),
      staleTime: 60_000,
    })),
    combine: (results) => ({
      data: ROLES.map((role, i) => ({ role, count: results[i]!.data })),
      isPending: results.some((r) => r.isPending),
      error: results.find((r) => r.error)?.error ?? null,
    }),
  });
}

export function useInactiveUserCount() {
  return useQuery({
    queryKey: adminDashboardKeys.inactive,
    queryFn: () => countUsers({ status: 'INACTIVE' }),
    staleTime: 60_000,
  });
}

/** Thao tác gần đây trong nhật ký (Backend mặc định lấy 7 ngày gần nhất). */
export function useRecentAudit(pageSize = 6) {
  return useQuery({
    queryKey: [...adminDashboardKeys.recentAudit, pageSize] as const,
    queryFn: async () =>
      (await http.get<AuditLogPageData>('/audit-logs', { params: { page: 1, pageSize } })).data.items,
  });
}
