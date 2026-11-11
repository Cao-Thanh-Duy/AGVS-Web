import { Badge } from '@/components/ui/badge';
import type { Schema } from '@/types/api';

/** Trạng thái ACTIVE / RETIRED của danh mục (xe, kịch bản, preset…): luôn kèm chữ, không chỉ màu. */
export function ActiveStatusBadge({ status }: { status: Schema<'ActiveStatus'> }) {
  return status === 'ACTIVE' ? (
    <Badge variant="success">Đang dùng</Badge>
  ) : (
    <Badge variant="secondary">Ngừng dùng</Badge>
  );
}
