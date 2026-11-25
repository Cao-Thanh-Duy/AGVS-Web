import { useQuery } from '@tanstack/react-query';

import { http } from '@/api/client';

import type { ExerciseReferences, Manual } from '../types';

export const referencesKeys = {
  version: (versionId: string) => ['exercises', 'references', versionId] as const,
  manual: (syllabusId: string) => ['manuals', 'manual', syllabusId] as const,
  page: (syllabusId: string, page: number) => ['manuals', 'page', syllabusId, page] as const,
};

/** Tham chiếu giáo trình của một phiên bản bài (mục, trang có ảnh, khung tiêu đề, câu trích, chỗ dùng). */
export function useVersionReferences(versionId: string | undefined) {
  return useQuery({
    queryKey: referencesKeys.version(versionId ?? ''),
    queryFn: async () =>
      (await http.get<ExerciseReferences>(`/exercise-versions/${versionId ?? ''}/references`)).data,
    enabled: Boolean(versionId),
  });
}

/** Trang có ảnh + nhãn số trang in của cả lần ban hành (để hiện "tr. 8-22" cho trang lân cận). */
export function useManual(syllabusId: string | null | undefined) {
  return useQuery({
    queryKey: referencesKeys.manual(syllabusId ?? ''),
    queryFn: async () => (await http.get<Manual>(`/syllabi/${syllabusId ?? ''}/manual`)).data,
    enabled: Boolean(syllabusId),
    staleTime: 10 * 60_000,
  });
}

/**
 * Ảnh một trang giáo trình. Ảnh cần Bearer token (giáo trình nội bộ) nên không đặt thẳng URL API vào <img>: tải bằng
 * axios rồi đổi sang data URL (không phải thu hồi như object URL); ảnh không đổi theo SHA nên giữ cache cả phiên.
 */
export function usePageImage(syllabusId: string | null | undefined, page: number | undefined) {
  return useQuery({
    queryKey: referencesKeys.page(syllabusId ?? '', page ?? 0),
    queryFn: async () => {
      const blob = (
        await http.get<Blob>(`/syllabi/${syllabusId ?? ''}/manual/pages/${page ?? 0}`, {
          responseType: 'blob',
        })
      ).data;
      return { blob, url: await toDataUrl(blob) };
    },
    enabled: Boolean(syllabusId) && Boolean(page),
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    retry: false,
  });
}

function toDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Không đọc được ảnh'));
    reader.readAsDataURL(blob);
  });
}

/** Mở ảnh cỡ lớn ở thẻ mới (trình duyệt chặn mở data URL trực tiếp nên dùng object URL, thu hồi sau 1 phút). */
export function openImage(blob: Blob) {
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener');
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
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
