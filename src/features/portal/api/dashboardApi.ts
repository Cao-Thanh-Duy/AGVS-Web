import { useQuery } from '@tanstack/react-query';

import { http } from '@/api/client';
import type { Schema } from '@/types/api';

export type Dashboard = Schema<'Dashboard'>;

/** Số liệu W-02 theo vai trò của người đang đăng nhập (SRS 3.5.1). */
export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'] as const,
    queryFn: async () => (await http.get<Dashboard>('/dashboard')).data,
    refetchOnWindowFocus: true,
  });
}
