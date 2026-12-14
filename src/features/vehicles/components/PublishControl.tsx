import { CircleAlert, Rocket } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';

import { authoringErrors, usePublishVehicle } from '../api/authoringApi';
import type { VehicleDetail, VehicleReadiness } from '../types';

/** Nút Đưa vào sử dụng kèm danh sách phần còn thiếu; phương tiện đang dùng thì không hiện. */
export function PublishControl({
  vehicle,
  readiness,
  onOpenIssue,
}: {
  vehicle: VehicleDetail;
  readiness: VehicleReadiness | undefined;
  onOpenIssue: (field: string) => void;
}) {
  const publish = usePublishVehicle(vehicle.id);
  const [confirm, setConfirm] = useState(false);
  const issues = readiness?.issues ?? [];
  if (vehicle.status === 'ACTIVE') return null;
  const label = vehicle.status === 'RETIRED' ? 'Dùng lại' : 'Đưa vào sử dụng';
  return (
    <>
      {issues.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <CircleAlert className="text-destructive" aria-hidden /> Còn thiếu {issues.length}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-80 max-w-sm overflow-y-auto">
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Cần đủ các mục này mới đưa vào sử dụng được
            </DropdownMenuLabel>
            {issues.map((i) => (
              <DropdownMenuItem key={i.field + i.message} onSelect={() => onOpenIssue(i.field)}>
                {i.message}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      <Button disabled={!readiness?.ready || publish.isPending} onClick={() => setConfirm(true)}>
        <Rocket aria-hidden /> {label}
      </Button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={label}
        description={`Học viên đang mở bản mô phỏng sẽ nhận được ${vehicle.name} ngay. Sau đó bạn vẫn sửa được, và có thể ngừng dùng bất cứ lúc nào.`}
        confirmLabel={label}
        onConfirm={async () => {
          try {
            await publish.mutateAsync();
            toast.success(`${vehicle.name} đã đưa vào sử dụng.`);
          } catch (error) {
            toast.error(authoringErrors(error).join(' '));
            throw error;
          }
        }}
      />
    </>
  );
}
