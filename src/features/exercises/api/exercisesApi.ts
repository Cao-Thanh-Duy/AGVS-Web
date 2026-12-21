import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';

import type {
  ExerciseDetail,
  ExerciseFilters,
  ExercisePage,
  ExerciseValidationResult,
  ExerciseVersion,
  ExerciseVersionInput,
  ExerciseVersionPage,
  ExerciseVersionSummary,
} from '../types';

export const exercisesKeys = {
  all: ['exercises'] as const,
  list: (filters: ExerciseFilters) => ['exercises', 'list', filters] as const,
  detail: (id: string) => ['exercises', 'detail', id] as const,
  reviews: (page: number) => ['exercises', 'reviews', page] as const,
  version: (id: string) => ['exercises', 'version', id] as const,
  versions: (exerciseId: string) => ['exercises', 'versions', exerciseId] as const,
};

export function useExercises(filters: ExerciseFilters) {
  return useQuery({
    queryKey: exercisesKeys.list(filters),
    queryFn: async () => (await http.get<ExercisePage>('/exercises', { params: filters })).data,
    placeholderData: keepPreviousData,
  });
}

export function useExercise(id: string | undefined) {
  return useQuery({
    queryKey: exercisesKeys.detail(id ?? ''),
    queryFn: async () => (await http.get<ExerciseDetail>(`/exercises/${id ?? ''}`)).data,
    enabled: Boolean(id),
    // form đang sửa không được bị làm mới ngầm
    staleTime: Infinity,
    gcTime: 0,
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: exercisesKeys.all });
}

export function useCreateExercise() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (body: ExerciseVersionInput) =>
      (await http.post<ExerciseDetail>('/exercises', body)).data,
    onSuccess: invalidate,
  });
}

export function useSaveDraft() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: ExerciseVersionInput }) =>
      (await http.put<ExerciseVersion>(`/exercises/${id}/draft`, body)).data,
    onSuccess: invalidate,
  });
}

export function useDuplicateExercise() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) =>
      (await http.post<ExerciseDetail>(`/exercises/${id}/duplicate`, { name })).data,
    onSuccess: invalidate,
  });
}

/** Xoá bài nháp của chính mình (contract.32): bài chưa từng duyệt, lượt chạy thử xoá theo. */
export function useDeleteExercise() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      await http.delete(`/exercises/${id}`);
    },
    onSuccess: invalidate,
  });
}

export async function validateVersion(versionId: string): Promise<ExerciseValidationResult> {
  return (await http.post<ExerciseValidationResult>(`/exercise-versions/${versionId}/validate`)).data;
}

export function useSubmitVersion() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ versionId, note }: { versionId: string; note?: string }) =>
      (await http.post(`/exercise-versions/${versionId}/submit`, note ? { note } : {})).data,
    onSuccess: invalidate,
  });
}

/** W-09: phiên bản PENDING, cũ nhất trước. */
/** Hàng chờ duyệt, bài mới nộp lên đầu (Duy 21/12, contract.68); `q` tìm tên / mã / người soạn, `vehicleId` lọc xe (contract.69). */
export function useReviewQueue(page: number, filter: { q?: string; vehicleId?: string } = {}) {
  return useQuery({
    queryKey: [...exercisesKeys.reviews(page), filter.q ?? '', filter.vehicleId ?? ''],
    queryFn: async () =>
      (
        await http.get<ExerciseVersionPage>('/exercise-reviews', {
          params: {
            page,
            pageSize: 20,
            sort: '-submittedAt',
            q: filter.q || undefined,
            vehicleId: filter.vehicleId || undefined,
          },
        })
      ).data,
    placeholderData: keepPreviousData,
  });
}

export function useVersion(id: string | undefined) {
  return useQuery({
    queryKey: exercisesKeys.version(id ?? ''),
    queryFn: async () => (await http.get<ExerciseVersion>(`/exercise-versions/${id ?? ''}`)).data,
    enabled: Boolean(id),
  });
}

export function useVersionList(exerciseId: string | undefined) {
  return useQuery({
    queryKey: exercisesKeys.versions(exerciseId ?? ''),
    // hợp đồng trả mảng (không phân trang); trước đây đọc `.items` nên P-10 không so được với bản trước
    queryFn: async () =>
      (await http.get<ExerciseVersionSummary[]>(`/exercises/${exerciseId ?? ''}/versions`)).data,
    enabled: Boolean(exerciseId),
  });
}

export function useReviewVersion() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({
      versionId,
      decision,
      reason,
    }: {
      versionId: string;
      decision: 'APPROVE' | 'RETURN';
      reason?: string;
    }) =>
      (
        await http.post<ExerciseVersionSummary>(`/exercise-versions/${versionId}/review`, {
          decision,
          reason,
        })
      ).data,
    onSuccess: invalidate,
  });
}

export type LifecycleAction = 'publish' | 'withdraw' | 'retire';

/** Publish (READY → PUBLISHED), Withdraw (PUBLISHED → READY), Retire (→ RETIRED) — chỉ Training Manager. */
export function useLifecycle() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ versionId, action }: { versionId: string; action: LifecycleAction }) =>
      (await http.post<ExerciseVersionSummary>(`/exercise-versions/${versionId}/${action}`, {})).data,
    onSuccess: invalidate,
  });
}

/** Bài giao được cho lớp: phiên bản hiện hành READY hoặc PUBLISHED (W-11, SRS 3.7.2). */
export function useAssignableExercises() {
  const results = useQueries({
    // trạng thái của bài = phiên bản mới nhất; bài có bản đã duyệt mà đang soạn / chờ duyệt / bị trả lại bản mới
    // vẫn giao được bản đã duyệt (Duy 10/12) — lấy cả các trạng thái đó rồi giữ bài có currentApprovedVersionId
    queries: (['READY', 'PUBLISHED', 'DRAFT', 'PENDING', 'RETURNED'] as const).map((status) => ({
      queryKey: exercisesKeys.list({ page: 1, pageSize: 100, status }),
      queryFn: async () =>
        (await http.get<ExercisePage>('/exercises', { params: { page: 1, pageSize: 100, status } })).data,
    })),
  });
  return {
    isPending: results.some((r) => r.isPending),
    error: results.find((r) => r.error)?.error ?? null,
    exercises: results
      .flatMap((r) => r.data?.items ?? [])
      .filter((e) => e.status === 'READY' || e.status === 'PUBLISHED' || Boolean(e.currentApprovedVersionId))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}
