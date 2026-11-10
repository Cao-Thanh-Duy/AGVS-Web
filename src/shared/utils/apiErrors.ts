import { isNetworkError, toApiError, type ApiError } from '@/api/client';

/**
 * Câu báo lỗi chung theo `code` cho các thao tác lưu / đổi trạng thái của Portal. Lỗi riêng của từng màn hình
 * (DUPLICATE, IN_USE, LAST_ACTIVE_VEHICLE…) xử lý ở feature trước khi rơi xuống đây.
 */
export function describeApiError(error: unknown): string {
  if (isNetworkError(error)) return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
  switch (toApiError(error)?.code) {
    case 'VALIDATION_FAILED':
      return 'Dữ liệu chưa hợp lệ. Sửa các ô được đánh dấu rồi lưu lại.';
    case 'CONCURRENT_EDIT':
      return 'Người khác vừa sửa dữ liệu này. Đóng lại, mở lại để lấy bản mới rồi sửa tiếp.';
    case 'NOT_FOUND':
      return 'Không tìm thấy dữ liệu, có thể đã bị xoá. Tải lại trang.';
    case 'FORBIDDEN':
      return 'Tài khoản của bạn không có quyền làm thao tác này.';
    default:
      return 'Chưa lưu được. Thử lại sau ít phút.';
  }
}

/**
 * Lỗi từng field của VALIDATION_FAILED (`details[].field` dạng "speedZones[0].limitKmh") → map field → câu báo,
 * để form đặt lỗi đúng ô. Field không khớp ô nào thì nơi gọi hiện câu chung.
 */
export function fieldErrors(error: unknown): Record<string, string> {
  const api: ApiError | null = toApiError(error);
  if (api?.code !== 'VALIDATION_FAILED') return {};
  const result: Record<string, string> = {};
  for (const d of api.details) {
    // "speedZones[0].limitKmh" → "speedZones.0.limitKmh" (cách react-hook-form đặt tên field)
    result[d.field.replace(/\[(\d+)\]/g, '.$1')] ??= d.message;
  }
  return result;
}
