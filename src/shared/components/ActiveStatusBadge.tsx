import { Badge } from '@/components/ui/badge';
import type { Schema } from '@/types/api';

/**
 * Trạng thái ACTIVE / RETIRED của danh mục (xe, kịch bản, preset…): luôn kèm chữ, không chỉ màu.
 * `onInk`: nằm trên thẻ nền mực (thẻ đang chọn) — dùng màu chữ trên nền mực cho đủ tương phản (QA 03/12, axe).
 */
export function ActiveStatusBadge({
  status,
  onInk = false,
}: {
  status: Schema<'ActiveStatus'>;
  onInk?: boolean;
}) {
  const label = status === 'ACTIVE' ? 'Đang dùng' : 'Ngừng dùng';
  if (onInk)
    return (
      <Badge className="border-transparent bg-primary-foreground/15 text-primary-foreground">{label}</Badge>
    );
  return status === 'ACTIVE' ? (
    <Badge variant="success">{label}</Badge>
  ) : (
    <Badge variant="secondary">{label}</Badge>
  );
}
