import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { http } from '@/api/client';

import type { AuditFilters, AuditLogPage } from '../types';

export interface AuditQuery extends AuditFilters {
  page: number;
  pageSize: number;
}

export function useAuditLogs(query: AuditQuery) {
  return useQuery({
    queryKey: ['audit-logs', query] as const,
    queryFn: async () => (await http.get<AuditLogPage>('/audit-logs', { params: query })).data,
    placeholderData: keepPreviousData,
  });
}

export async function exportAuditLogs(filters: AuditFilters): Promise<Blob> {
  return (await http.get<Blob>('/audit-logs/export', { params: filters, responseType: 'blob' })).data;
}
