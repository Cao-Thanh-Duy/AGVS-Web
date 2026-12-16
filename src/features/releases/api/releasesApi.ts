import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';

import type { ClientRelease, ClientReleasePage, ReleaseApp, UploadReleaseInput } from '../types';

export const releasesKeys = {
  all: ['releases'] as const,
  list: (query: ReleasesQuery) => ['releases', 'list', query] as const,
};

export interface ReleasesQuery {
  app?: ReleaseApp;
  /** true = thùng rác (contract.57). */
  trash?: boolean;
  page: number;
  pageSize: number;
}

export function useClientReleases(query: ReleasesQuery) {
  return useQuery({
    queryKey: releasesKeys.list(query),
    queryFn: async () => (await http.get<ClientReleasePage>('/client-releases', { params: query })).data,
    placeholderData: keepPreviousData,
  });
}

export function useUploadRelease() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      input,
      onProgress,
    }: {
      input: UploadReleaseInput;
      onProgress?: (ratio: number) => void;
    }) => {
      const form = new FormData();
      form.append('app', input.app);
      form.append('version', input.version);
      form.append('package', input.package);
      if (input.signature) form.append('signature', input.signature);
      form.append('mandatory', String(input.mandatory));
      if (input.releaseNotes) form.append('releaseNotes', input.releaseNotes);
      return (
        await http.post<ClientRelease>('/client-releases', form, {
          // ghi đè header JSON mặc định, nếu không axios đổi FormData thành JSON
          headers: { 'Content-Type': 'multipart/form-data' },
          // gói Simulator cỡ GB: không đặt hạn chờ
          timeout: 0,
          onUploadProgress: (e) => e.total && onProgress?.(e.loaded / e.total),
        })
      ).data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: releasesKeys.all }),
  });
}

export function useRollbackRelease() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (releaseId: string) =>
      (await http.post<ClientRelease>(`/client-releases/${releaseId}/rollback`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: releasesKeys.all }),
  });
}

/** Chuyển bản không còn phát hành vào thùng rác (contract.57); file gói còn nguyên, khôi phục được. */
export function useTrashRelease() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (releaseId: string) =>
      (await http.delete<ClientRelease>(`/client-releases/${releaseId}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: releasesKeys.all }),
  });
}

export function useRestoreRelease() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (releaseId: string) =>
      (await http.post<ClientRelease>(`/client-releases/${releaseId}/restore`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: releasesKeys.all }),
  });
}

/** Xoá vĩnh viễn bản trong thùng rác: máy chủ xoá file gói, không hoàn tác được. */
export function usePurgeRelease() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (releaseId: string) => {
      await http.delete(`/client-releases/${releaseId}/purge`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: releasesKeys.all }),
  });
}
