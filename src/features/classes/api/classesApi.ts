import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';
import { saveBlob } from '@/shared/utils/files';

import type {
  AddMembersResult,
  Assignment,
  AssignmentOptions,
  AssignmentResultPage,
  ClassInput,
  ClassMember,
  ClassPage,
  ClassProgress,
  ClassStatus,
  TrainingClass,
} from '../types';

export interface ClassFilters {
  page: number;
  pageSize: number;
  q?: string;
  status?: ClassStatus;
  /** contract.53: chỉ lớp của khoá học này. */
  courseId?: string;
}

export const classesKeys = {
  all: ['classes'] as const,
  list: (f: ClassFilters) => ['classes', 'list', f] as const,
  detail: (id: string) => ['classes', 'detail', id] as const,
  members: (id: string) => ['classes', 'members', id] as const,
  assignments: (id: string) => ['classes', 'assignments', id] as const,
  progress: (id: string) => ['classes', 'progress', id] as const,
  assignmentResults: (id: string, exerciseId: string) =>
    ['classes', 'assignment-results', id, exerciseId] as const,
};

export function useClasses(filters: ClassFilters) {
  return useQuery({
    queryKey: classesKeys.list(filters),
    queryFn: async () => (await http.get<ClassPage>('/classes', { params: filters })).data,
    placeholderData: keepPreviousData,
  });
}

export function useClass(id: string) {
  return useQuery({
    queryKey: classesKeys.detail(id),
    queryFn: async () => (await http.get<TrainingClass>(`/classes/${id}`)).data,
  });
}

export function useMembers(id: string) {
  return useQuery({
    queryKey: classesKeys.members(id),
    queryFn: async () => (await http.get<ClassMember[]>(`/classes/${id}/members`)).data,
    // trang Kết quả gọi khi chưa chọn lớp (id rỗng) → không gọi /classes//members
    enabled: !!id,
  });
}

export function useAssignments(id: string) {
  return useQuery({
    queryKey: classesKeys.assignments(id),
    queryFn: async () => (await http.get<Assignment[]>(`/classes/${id}/assignments`)).data,
  });
}

/** Kết quả của học viên lớp với một bài giao (GET /results lọc lớp + bài): trạng thái, điểm, nhận xét mới nhất (contract.29). */
export function useAssignmentResults(classId: string, exerciseId: string | undefined) {
  return useQuery({
    queryKey: classesKeys.assignmentResults(classId, exerciseId ?? ''),
    queryFn: async () =>
      (
        await http.get<AssignmentResultPage>('/results', {
          params: { classId, exerciseId, pageSize: 200, sort: 'traineeName' },
        })
      ).data,
    enabled: !!classId && !!exerciseId,
  });
}

/** Tiến độ lớp (contract.51): mỗi học viên đã làm / đạt những bài giao nào, kèm số bài tự luyện ngoài lớp. */
export function useClassProgress(id: string) {
  return useQuery({
    queryKey: classesKeys.progress(id),
    queryFn: async () => (await http.get<ClassProgress>(`/classes/${id}/progress`)).data,
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: classesKeys.all });
}

export function useSaveClass() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: ClassInput }) =>
      id
        ? (await http.put<TrainingClass>(`/classes/${id}`, body)).data
        : (await http.post<TrainingClass>('/classes', body)).data,
    onSuccess: invalidate,
  });
}

/** Bắt đầu lớp sắp mở, kết thúc / mở lại lớp (contract.56), hoặc tạo lại mã lớp (mã cũ hết hiệu lực). */
export function useClassAction() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: ClassAction }) =>
      (await http.post<TrainingClass>(`/classes/${id}/${action}`, {})).data,
    onSuccess: invalidate,
  });
}

export type ClassAction = 'start' | 'archive' | 'reopen' | 'class-code';

/** Bản tổng kết lớp PDF / CSV (contract.56). */
export function useClassReport() {
  return useMutation({
    mutationFn: async ({ id, format }: { id: string; format: 'PDF' | 'CSV' }) => {
      const res = await http.get<Blob>(`/classes/${id}/report`, { params: { format }, responseType: 'blob' });
      const name = /filename="?([^";]+)/.exec(String(res.headers['content-disposition'] ?? ''))?.[1];
      saveBlob(res.data, name ?? `tong-ket-lop.${format.toLowerCase()}`);
    },
  });
}

export function useAddMembers() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, usernames }: { id: string; usernames: string[] }) =>
      (await http.post<AddMembersResult>(`/classes/${id}/members`, { usernames })).data,
    onSuccess: invalidate,
  });
}

export function useRemoveMember() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, userId }: { id: string; userId: string }) => {
      await http.delete(`/classes/${id}/members/${userId}`);
    },
    onSuccess: invalidate,
  });
}

export function useAssignExercise() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({
      classId,
      exerciseId,
      versionId,
      dueAt,
      options,
    }: {
      classId: string;
      exerciseId: string;
      /** contract.49 — một phiên bản đã duyệt (READY / PUBLISHED); bỏ trống = bản hiện hành */
      versionId?: string | null;
      dueAt: string | null;
      options: AssignmentOptions;
    }) =>
      (
        await http.post<Assignment>(`/classes/${classId}/assignments`, {
          exerciseId,
          versionId,
          dueAt,
          ...options,
        })
      ).data,
    onSuccess: invalidate,
  });
}

export function useUpdateAssignment() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({
      id,
      dueAt,
      options,
    }: {
      id: string;
      dueAt: string | null;
      options: AssignmentOptions;
    }) => (await http.put<Assignment>(`/assignments/${id}`, { dueAt, ...options })).data,
    onSuccess: invalidate,
  });
}

export function useCancelAssignment() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => (await http.post<Assignment>(`/assignments/${id}/cancel`)).data,
    onSuccess: invalidate,
  });
}
