import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';

import type {
  AssignRoleRequest,
  CreateUserRequest,
  TemporaryPassword,
  UpdateUserRequest,
  User,
  UserFilters,
  UserImportPreview,
  UserImportResult,
  UserPage,
} from '../types';

export const usersKeys = {
  all: ['users'] as const,
  list: (filters: UserFilters) => ['users', 'list', filters] as const,
};

export function useUsers(filters: UserFilters) {
  return useQuery({
    queryKey: usersKeys.list(filters),
    queryFn: async () => (await http.get<UserPage>('/users', { params: filters })).data,
    // giữ trang cũ trên màn hình khi đổi trang / bộ lọc, tránh bảng nháy trống
    placeholderData: keepPreviousData,
  });
}

function useInvalidateUsers() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: usersKeys.all });
}

/** Gợi ý tên đăng nhập AGVS.<viết tắt họ đệm>-<Tên> theo họ tên, Backend đã tránh trùng (thêm số). */
export function useUsernameSuggestion(fullName: string, enabled: boolean) {
  return useQuery({
    queryKey: ['users', 'username-suggestion', fullName] as const,
    queryFn: async () =>
      (await http.get<{ username: string | null }>('/users/username-suggestion', { params: { fullName } }))
        .data,
    enabled: enabled && fullName.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
}

export function useCreateUser() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: async (body: CreateUserRequest) => (await http.post<User>('/users', body)).data,
    onSuccess: invalidate,
  });
}

export function useUpdateUser() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateUserRequest }) =>
      (await http.put<User>(`/users/${id}`, body)).data,
    onSuccess: invalidate,
  });
}

export function useAssignRole() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: AssignRoleRequest }) =>
      (await http.put<User>(`/users/${id}/role`, body)).data,
    onSuccess: invalidate,
  });
}

export function useResetPassword() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: async (id: string) =>
      (await http.post<TemporaryPassword>(`/users/${id}/reset-password`)).data,
    onSuccess: invalidate,
  });
}

export async function downloadImportTemplate(format: 'XLSX' | 'CSV'): Promise<Blob> {
  return (await http.get<Blob>('/users/import/template', { params: { format }, responseType: 'blob' })).data;
}

export function useImportPreview() {
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      // instance mặc định gửi JSON: axios sẽ đổi FormData thành JSON nếu không ghi đè; trình duyệt tự thêm boundary
      return (
        await http.post<UserImportPreview>('/users/import/preview', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60_000,
        })
      ).data;
    },
  });
}

export function useConfirmImport() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: async (previewId: string) =>
      (await http.post<UserImportResult>('/users/import/confirm', { previewId })).data,
    onSuccess: invalidate,
  });
}
