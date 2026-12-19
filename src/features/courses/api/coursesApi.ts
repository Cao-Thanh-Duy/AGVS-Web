import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';
import { saveBlob } from '@/shared/utils/files';

import type { Course, CourseInput, CourseReport, CourseStatus } from '../types';

export const coursesKeys = {
  all: ['courses'] as const,
  list: (status?: CourseStatus) => ['courses', 'list', status ?? ''] as const,
  detail: (id: string) => ['courses', 'detail', id] as const,
  report: (id: string) => ['courses', 'report', id] as const,
};

/** Danh sách khoá học (khoá đang mở trước). Giảng viên dùng để chọn khoá khi tạo lớp. */
export function useCourses(status?: CourseStatus) {
  return useQuery({
    queryKey: coursesKeys.list(status),
    queryFn: async () => (await http.get<Course[]>('/courses', { params: { status } })).data,
  });
}

export function useCourse(id: string) {
  return useQuery({
    queryKey: coursesKeys.detail(id),
    queryFn: async () => (await http.get<Course>(`/courses/${id}`)).data,
  });
}

/** Báo cáo tổng kết khoá: từng lớp và cả khoá (giảng viên chỉ thấy lớp của mình). */
export function useCourseReport(id: string) {
  return useQuery({
    queryKey: coursesKeys.report(id),
    queryFn: async () => (await http.get<CourseReport>(`/courses/${id}/report`)).data,
  });
}

function useInvalidate() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: coursesKeys.all });
    // lớp hiện tên khoá: đổi tên / mã khoá thì danh sách lớp cũng phải tải lại
    void client.invalidateQueries({ queryKey: ['classes'] });
  };
}

/** Tạo / sửa khoá học — chỉ Training Manager. */
export function useSaveCourse() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: CourseInput }) =>
      id
        ? (await http.put<Course>(`/courses/${id}`, body)).data
        : (await http.post<Course>('/courses', body)).data,
    onSuccess: invalidate,
  });
}

/** Kết thúc (không nhận lớp mới) hoặc mở lại khoá học — chỉ Training Manager. */
export function useCourseAction() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'end' | 'reopen' }) =>
      (await http.post<Course>(`/courses/${id}/${action}`, {})).data,
    onSuccess: invalidate,
  });
}

/** Bản tổng kết khoá PDF / CSV (contract.65): cùng phạm vi với báo cáo — giảng viên chỉ lớp của mình. */
export function useCourseReportFile() {
  return useMutation({
    mutationFn: async ({ id, format }: { id: string; format: 'PDF' | 'CSV' }) => {
      const res = await http.get<Blob>(`/courses/${id}/report/file`, {
        params: { format },
        responseType: 'blob',
      });
      const name = /filename="?([^";]+)/.exec(String(res.headers['content-disposition'] ?? ''))?.[1];
      saveBlob(res.data, name ?? `tong-ket-khoa.${format.toLowerCase()}`);
    },
  });
}
