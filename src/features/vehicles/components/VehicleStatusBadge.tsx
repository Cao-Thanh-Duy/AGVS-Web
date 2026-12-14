import { Badge } from '@/components/ui/badge';
import { ActiveStatusBadge } from '@/shared/components/ActiveStatusBadge';

import type { VehicleStatus } from '../types';

/** Trạng thái phương tiện: thêm Bản nháp so với ActiveStatusBadge dùng chung. */
export function VehicleStatusBadge({ status, onInk = false }: { status: VehicleStatus; onInk?: boolean }) {
  if (status !== 'DRAFT') return <ActiveStatusBadge status={status} onInk={onInk} />;
  return onInk ? (
    <Badge className="border-transparent bg-primary-foreground/15 text-primary-foreground">Bản nháp</Badge>
  ) : (
    <Badge variant="info">Bản nháp</Badge>
  );
}
