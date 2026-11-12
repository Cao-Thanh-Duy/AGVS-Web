import { isAxiosError } from 'axios';

/** Lỗi của request tải file trả về Blob; đọc lại `code` từ thân JSON để báo đúng (vd. EXPORT_TOO_LARGE). */
export async function blobErrorCode(error: unknown): Promise<string | undefined> {
  if (!isAxiosError(error) || !(error.response?.data instanceof Blob)) return undefined;
  try {
    const body = JSON.parse(await error.response.data.text()) as { code?: string };
    return body.code;
  } catch {
    return undefined;
  }
}
