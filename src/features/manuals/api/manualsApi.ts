import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { http } from '@/api/client';

import type {
  ConfirmManualUploadRequest,
  ExerciseReferences,
  Manual,
  ManualSummary,
  ManualUploadPreview,
} from '../types';

export const referencesKeys = {
  version: (versionId: string) => ['exercises', 'references', versionId] as const,
  manual: (syllabusId: string) => ['manuals', 'manual', syllabusId] as const,
  file: (syllabusId: string) => ['manuals', 'file', syllabusId] as const,
};

/** Tham chiếu giáo trình của một phiên bản bài (mục, trang, khung tiêu đề, câu trích, chỗ dùng) — suy từ kịch bản các giai đoạn. */
export function useVersionReferences(versionId: string | undefined) {
  return useQuery({
    queryKey: referencesKeys.version(versionId ?? ''),
    queryFn: async () =>
      (await http.get<ExerciseReferences>(`/exercise-versions/${versionId ?? ''}/references`)).data,
    enabled: Boolean(versionId),
  });
}

/** Các trang + nhãn số trang in của bản giáo trình (để hiện "tr. 8-22" cho trang lân cận). */
export function useManual(syllabusId: string | null | undefined) {
  return useQuery({
    queryKey: referencesKeys.manual(syllabusId ?? ''),
    queryFn: async () => (await http.get<Manual>(`/syllabi/${syllabusId ?? ''}/manual`)).data,
    enabled: Boolean(syllabusId),
    staleTime: 10 * 60_000,
  });
}

/**
 * File PDF của bản giáo trình (Duy 27/11: không tạo ảnh — trình duyệt vẽ trang bằng pdf.js). File cần Bearer token (giáo trình nội bộ)
 * nên tải bằng axios; một file vài MB, không đổi theo SHA nên giữ cả phiên. Trả kèm tài liệu pdf.js đã mở để vẽ từng trang.
 */
export function useManualPdf(syllabusId: string | null | undefined) {
  return useQuery({
    queryKey: referencesKeys.file(syllabusId ?? ''),
    queryFn: async () => {
      const data = (
        await http.get<ArrayBuffer>(`/syllabi/${syllabusId ?? ''}/manual/file`, {
          responseType: 'arraybuffer',
          // PDF giáo trình 5 – 13 MB: 15 giây mặc định của http không đủ khi mạng chậm
          timeout: 120_000,
        })
      ).data;
      const { openPdf } = await import('../utils/pdf');
      return { data, doc: await openPdf(data) };
    },
    enabled: Boolean(syllabusId),
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    retry: false,
    // tài liệu pdf.js không phải dữ liệu thuần: không so sánh / sao chép cấu trúc
    structuralSharing: false,
  });
}

/** Mở PDF ở thẻ mới, nhảy tới trang (object URL, thu hồi sau 1 phút). */
export function openPdfTab(data: ArrayBuffer, page: number) {
  const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
  window.open(`${url}#page=${page}`, '_blank', 'noopener');
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * Mở toàn bộ PDF của bản giáo trình ở thẻ mới (Duy 28/11: trang Giáo trình xem được cả tài liệu). Mở thẻ trống ngay lúc bấm rồi
 * mới tải file — mở sau khi chờ tải thì trình duyệt chặn cửa sổ bật lên. File cần Bearer token nên không mở thẳng đường dẫn API.
 */
export function useOpenManualPdf() {
  return useMutation({
    mutationFn: async (syllabusId: string) => {
      const tab = window.open('', '_blank');
      try {
        const data = (
          await http.get<ArrayBuffer>(`/syllabi/${syllabusId}/manual/file`, {
            responseType: 'arraybuffer',
            timeout: 120_000,
          })
        ).data;
        const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
        if (tab) tab.location.href = url;
        else window.open(url, '_blank', 'noopener');
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch (error) {
        tab?.close();
        throw error;
      }
    },
  });
}

/** Mọi bản giáo trình (trang Giáo trình). */
export function useManuals() {
  return useQuery({
    queryKey: ['manuals', 'list'] as const,
    queryFn: async () => (await http.get<ManualSummary[]>('/manuals')).data,
  });
}

/** Bước 1 nạp giáo trình: gửi PDF, máy chủ đọc mã, lần ban hành, mục lục (chưa lưu). */
export function usePreviewManual() {
  return useMutation({
    mutationFn: async ({ file, onProgress }: { file: File; onProgress?: (percent: number) => void }) => {
      const form = new FormData();
      form.append('file', file);
      return (
        await http.post<ManualUploadPreview>('/manuals/preview', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 0,
          onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
        })
      ).data;
    },
  });
}

/** Bước 2: xác nhận lưu bản giáo trình (thay file cũ nếu cùng bản). */
/** Đặt lại xe / thiết bị dùng một bản giáo trình (contract.67); ô Giáo trình của xe đổi theo. */
export function useSetManualVehicles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ syllabusId, vehicleIds }: { syllabusId: string; vehicleIds: string[] }) =>
      (await http.put<ManualSummary>(`/syllabi/${syllabusId}/vehicles`, { vehicleIds })).data,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['manuals'] });
      await qc.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export function useConfirmManual() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ uploadId, body }: { uploadId: string; body: ConfirmManualUploadRequest }) =>
      (await http.post<Manual>(`/manuals/preview/${uploadId}/confirm`, body)).data,
    onSuccess: async () => {
      // tham chiếu, mục lục, file PDF đều theo bản giáo trình
      await qc.invalidateQueries({ queryKey: ['manuals'] });
      await qc.invalidateQueries({ queryKey: ['exercises', 'references'] });
      await qc.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

/**
 * Tham chiếu của một kịch bản: API chỉ tra theo phiên bản bài, nên đọc qua bài học (LEARN) cùng mã kịch bản — mỗi kịch bản
 * một bài học một giai đoạn, bước bắt buộc là mọi bước, quy tắc theo kịch bản. Không có bài học thì trả null.
 */
export function useScenarioLessonVersion(scenarioCode: string | undefined) {
  return useQuery({
    queryKey: ['manuals', 'lesson', scenarioCode ?? ''] as const,
    queryFn: async () => {
      const page = (
        await http.get<{ items: { code?: string | null; currentApprovedVersionId?: string | null }[] }>(
          '/exercises',
          { params: { purpose: 'LEARN', q: scenarioCode, page: 1, pageSize: 5 } },
        )
      ).data;
      return page.items.find((e) => e.code === scenarioCode)?.currentApprovedVersionId ?? null;
    },
    enabled: Boolean(scenarioCode),
    staleTime: 5 * 60_000,
  });
}
