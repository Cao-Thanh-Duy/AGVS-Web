import { formatBytes } from '@/shared/utils/format';

import { MAX_MODEL_BYTES } from '../types';

/** Lỗi thấy được trước khi tải lên; null = gửi được. Phần còn lại (ảnh, số tam giác, tên mảnh) máy chủ kiểm. */
export function checkModelFile(file: File): string | null {
  if (!/\.glb$/i.test(file.name))
    return 'Chọn file .glb. Trong Blender: File → Export → glTF 2.0, Format = glTF Binary (.glb).';
  if (file.size === 0) return 'File đang rỗng.';
  if (file.size > MAX_MODEL_BYTES)
    return `File ${formatBytes(file.size)}, tối đa ${formatBytes(MAX_MODEL_BYTES)}. Bật nén Draco khi xuất để giảm dung lượng.`;
  return null;
}

/** Câu báo sau khi lấy cấu trúc từ model; bộ phận mới ẩn sẵn với học viên (contract.61). */
export const structureNote = (r: { created: number; updated: number; actionsCreated: number }) =>
  `Tạo ${r.created}, cập nhật ${r.updated} bộ phận, thêm ${r.actionsCreated} hoạt động.` +
  (r.created > 0
    ? ' Bộ phận mới đang ẩn với học viên: bật con mắt ở bộ phận muốn cho xem rồi điền vị trí, chức năng.'
    : '');
