import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';
import { MEDIA } from '@/shared/constants/media';

import type {
  InProgressSession,
  ResultFilters,
  ResultSummary,
  SessionDetail,
  SessionSummary,
  TelemetrySample,
  TraineeResultPage,
} from '../types';
import type { ApronMapManifest } from '../utils/apronMaps';

export interface ResultQuery extends ResultFilters {
  page: number;
  pageSize: number;
  sort?: string;
}

export const resultsKeys = {
  all: ['results'] as const,
  list: (q: ResultQuery) => ['results', 'list', q] as const,
  summary: (f: ResultFilters) => ['results', 'summary', f] as const,
  inProgress: (classId?: string) => ['results', 'in-progress', classId ?? null] as const,
  session: (id: string) => ['results', 'session', id] as const,
  track: (id: string) => ['results', 'track', id] as const,
};

export function useResults(query: ResultQuery) {
  return useQuery({
    queryKey: resultsKeys.list(query),
    queryFn: async () => (await http.get<TraineeResultPage>('/results', { params: query })).data,
    placeholderData: keepPreviousData,
  });
}

export function useResultSummary(filters: ResultFilters) {
  return useQuery({
    queryKey: resultsKeys.summary(filters),
    // /results/summary không nhận traineeId, outcome — chỉ lớp, bài, khoảng thời gian
    queryFn: async () =>
      (
        await http.get<ResultSummary>('/results/summary', {
          params: {
            classId: filters.classId,
            exerciseId: filters.exerciseId,
            from: filters.from,
            to: filters.to,
          },
        })
      ).data,
    placeholderData: keepPreviousData,
  });
}

/** Học viên đang tập (BR-41: quá 10 phút không heartbeat thì Backend tự ngắt). Làm mới mỗi 30 giây. */
export function useInProgress(classId?: string) {
  return useQuery({
    queryKey: resultsKeys.inProgress(classId),
    queryFn: async () =>
      (await http.get<InProgressSession[]>('/sessions/in-progress', { params: { classId } })).data,
    refetchInterval: 30_000,
  });
}

export function useSessionDetail(id: string) {
  return useQuery({
    queryKey: resultsKeys.session(id),
    queryFn: async () => (await http.get<SessionDetail>(`/sessions/${id}`)).data,
  });
}

/** Đường chạy: lấy 1 mẫu mỗi 5 mẫu đủ để vẽ bản đồ. */
export function useSessionTrack(id: string) {
  return useQuery({
    queryKey: resultsKeys.track(id),
    queryFn: async () =>
      (
        await http.get<{ sessionId: string; samples: TelemetrySample[] }>(`/sessions/${id}/track`, {
          params: { everyNth: 5 },
        })
      ).data.samples,
  });
}

export function useSaveComment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (comment: string) =>
      (await http.put<SessionSummary>(`/sessions/${id}/comment`, { comment })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: resultsKeys.session(id) }),
  });
}

export async function exportResults(format: 'CSV' | 'PDF', filters: ResultFilters): Promise<Blob> {
  return (await http.get<Blob>('/results/export', { params: { format, ...filters }, responseType: 'blob' }))
    .data;
}

/** Danh mục bản đồ sân đỗ (file tĩnh trong public/media, sinh từ Unity bằng tools/apron-maps). */
export function useApronMaps() {
  return useQuery({
    queryKey: ['results', 'apron-maps'] as const,
    queryFn: async () => {
      const res = await fetch(MEDIA.apronMaps.data);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as ApronMapManifest;
    },
    staleTime: Infinity,
  });
}
