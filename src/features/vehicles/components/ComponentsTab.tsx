import { Ban, LoaderCircle, Pencil, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/shared/utils/cn';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useSetComponentStatus } from '../api/vehiclesApi';
import { ZONE_LABELS, type VehicleComponent, type VehicleDetail } from '../types';

import { ComponentEditorDialog } from './ComponentEditorDialog';

/**
 * W-04 tab Components (SRS 3.4.2): bộ phận / nút điều khiển client tô sáng khi tìm hiểu xe. Danh mục lấy từ Unity nên
 * Portal không thêm bộ phận; bộ phận không dùng nữa thì ngừng dùng (client không nhận) thay vì xoá.
 */
const ZONE_RANK: Record<VehicleComponent['zone'], number> = { EXTERIOR: 0, CABIN: 1, EXTERNAL_EQUIPMENT: 2 };

export function ComponentsTab({ vehicle, readOnly = false }: { vehicle: VehicleDetail; readOnly?: boolean }) {
  const [editing, setEditing] = useState<VehicleComponent | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [retiring, setRetiring] = useState<VehicleComponent | null>(null);
  const setStatus = useSetComponentStatus(vehicle.id);

  // Thứ tự và số như danh sách ở Tìm hiểu xe (Unity ExploreUI.SetParts): ngoài xe trước, cabin sau, mỗi nhóm theo danh mục
  const rows = useMemo(
    () =>
      [...vehicle.components].sort(
        (a, b) =>
          ZONE_RANK[a.zone] - ZONE_RANK[b.zone] ||
          a.displayOrder - b.displayOrder ||
          a.name.localeCompare(b.name, 'vi'),
      ),
    [vehicle.components],
  );
  const numberOf = useMemo(() => new Map(rows.map((c, i) => [c.id, i + 1])), [rows]);
  const retiredCount = rows.filter((c) => c.status === 'RETIRED').length;

  function openEditor(component: VehicleComponent) {
    setEditing(component);
    setEditorOpen(true);
  }

  async function reactivate(component: VehicleComponent) {
    try {
      await setStatus.mutateAsync({ componentId: component.id, status: 'ACTIVE' });
      toast.success(`Đã dùng lại bộ phận “${component.name}”.`);
    } catch (error) {
      toast.error(describeApiError(error));
    }
  }

  const retired = (c: VehicleComponent) => c.status === 'RETIRED';

  const allColumns: DataTableColumn<VehicleComponent>[] = [
    {
      key: 'order',
      header: '#',
      cell: (c) => <span className="font-mono text-muted-foreground">{numberOf.get(c.id)}</span>,
      className: 'w-12',
    },
    {
      key: 'name',
      header: 'Bộ phận',
      cell: (c) => (
        <div className={cn('grid gap-0.5', retired(c) && 'opacity-60')}>
          <span className="flex flex-wrap items-center gap-2 font-medium">
            {c.name}
            {retired(c) ? <Badge variant="secondary">Ngừng dùng</Badge> : null}
          </span>
          {c.code ? <span className="font-mono text-xs text-muted-foreground">{c.code}</span> : null}
        </div>
      ),
    },
    {
      key: 'zone',
      header: 'Khu vực',
      cell: (c) => <span className={cn(retired(c) && 'opacity-60')}>{ZONE_LABELS[c.zone]}</span>,
      className: 'hidden md:table-cell',
    },
    {
      key: 'location',
      header: 'Vị trí',
      cell: (c) => <span className={cn(retired(c) && 'opacity-60')}>{c.location}</span>,
      className: 'hidden lg:table-cell',
    },
    {
      key: 'key',
      header: 'Highlight key',
      cell: (c) => (
        <span className={cn('font-mono text-xs break-all', retired(c) && 'opacity-60')}>
          {c.highlightKey}
        </span>
      ),
      className: 'hidden sm:table-cell',
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'w-24 text-right',
      cell: (c) => {
        const pending = setStatus.isPending && setStatus.variables?.componentId === c.id;
        return (
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => openEditor(c)}
              aria-label={`Sửa ${c.name}`}
              title="Sửa"
            >
              <Pencil aria-hidden />
            </Button>
            {retired(c) ? (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => void reactivate(c)}
                disabled={pending}
                aria-label={`Dùng lại ${c.name}`}
                title="Dùng lại"
              >
                {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : <RotateCcw aria-hidden />}
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setRetiring(c)}
                aria-label={`Ngừng dùng ${c.name}`}
                title="Ngừng dùng"
              >
                <Ban aria-hidden />
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  // W-04 chỉ xem (Duy 18/12): sửa, ngừng dùng ở màn Quản lý
  const columns = readOnly ? allColumns.filter((c) => c.key !== 'actions' && c.key !== 'key') : allColumns;

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        {rows.length} bộ phận{retiredCount > 0 ? ` · ${retiredCount} ngừng dùng` : ''} · xếp theo thứ tự hiển
        thị trong client
      </p>
      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(c) => c.id}
        emptyMessage="Chưa có bộ phận nào. Bộ phận lấy theo danh mục của bản client."
        caption={`Bộ phận của ${vehicle.name}`}
      />

      <ComponentEditorDialog
        vehicleId={vehicle.id}
        component={editing}
        open={editorOpen}
        onOpenChange={setEditorOpen}
      />
      <ConfirmDialog
        open={retiring !== null}
        onOpenChange={(open) => !open && setRetiring(null)}
        title="Ngừng dùng bộ phận"
        description={`Bạn có chắc muốn ngừng dùng bộ phận “${retiring?.name ?? ''}”? Client sẽ không hiện và tô sáng bộ phận này nữa. Bạn có thể dùng lại bất cứ lúc nào.`}
        confirmLabel="Ngừng dùng"
        destructive
        onConfirm={async () => {
          if (!retiring) return;
          try {
            await setStatus.mutateAsync({ componentId: retiring.id, status: 'RETIRED' });
            toast.success('Đã ngừng dùng bộ phận.');
          } catch (error) {
            toast.error(describeApiError(error));
            throw error;
          }
        }}
      />
    </div>
  );
}
