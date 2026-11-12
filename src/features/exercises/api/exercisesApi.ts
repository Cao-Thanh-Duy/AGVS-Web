import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';

import type {
  ExerciseDetail,
  ExerciseFilters,
  ExercisePage,
  ExerciseValidationResult,
  ExerciseVersion,
  ExerciseVersionInput,
} from '../types';

export const exercisesKeys = {
  all: ['exercises'] as const,
  list: (filters: ExerciseFilters) => ['exercises', 'list', filters] as const,
  detail: (id: string) => ['exercises', 'detail', id] as const,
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
