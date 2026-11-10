import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useDeleteComponent } from '../api/vehiclesApi';
import { ZONE_LABELS, type VehicleComponent, type VehicleDetail } from '../types';

import { ComponentEditorDialog } from './ComponentEditorDialog';

/** W-04 tab Components (SRS 3.4.2): bộ phận / nút điều khiển client tô sáng khi tìm hiểu xe. */
export function ComponentsTab({ vehicle }: { vehicle: VehicleDetail }) {
  const [editing, setEditing] = useState<VehicleComponent | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [deleting, setDeleting] = useState<VehicleComponent | null>(null);
  const remove = useDeleteComponent(vehicle.id);

  const rows = useMemo(
    () =>
      [...vehicle.components].sort(
        (a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name, 'vi'),
      ),
    [vehicle.components],
  );

  function openEditor(component: VehicleComponent | null) {
    setEditing(component);
    setEditorOpen(true);
  }

  const columns: DataTableColumn<VehicleComponent>[] = [
    {
      key: 'order',
      header: '#',
      cell: (c) => <span className="font-mono text-muted-foreground">{c.displayOrder}</span>,
      className: 'w-12',
    },
    {
      key: 'name',
      header: 'Bộ phận',
      cell: (c) => (
        <div className="grid gap-0.5">
          <span className="font-medium">{c.name}</span>
          {c.code ? <span className="font-mono text-xs text-muted-foreground">{c.code}</span> : null}
        </div>
      ),
    },
    { key: 'zone', header: 'Khu vực', cell: (c) => ZONE_LABELS[c.zone], className: 'hidden md:table-cell' },
    { key: 'location', header: 'Vị trí', cell: (c) => c.location, className: 'hidden lg:table-cell' },
    {
      key: 'key',
      header: 'Highlight key',
      cell: (c) => <span className="font-mono text-xs break-all">{c.highlightKey}</span>,
      className: 'hidden sm:table-cell',
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'w-24 text-right',
      cell: (c) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEditor(c)} aria-label={`Sửa ${c.name}`}>
            <Pencil aria-hidden />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleting(c)} aria-label={`Xoá ${c.name}`}>
            <Trash2 aria-hidden />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {rows.length} bộ phận · xếp theo thứ tự hiển thị trong client
        </p>
        <Button size="sm" onClick={() => openEditor(null)}>
          <Plus aria-hidden /> Thêm bộ phận
        </Button>
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(c) => c.id}
        emptyMessage="Xe này chưa có bộ phận nào. Bấm “Thêm bộ phận” để bắt đầu."
        caption={`Bộ phận của ${vehicle.name}`}
      />

      <ComponentEditorDialog
        vehicleId={vehicle.id}
        component={editing}
        siblings={vehicle.components}
        open={editorOpen}
        onOpenChange={setEditorOpen}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xoá bộ phận"
        description={`Bạn có chắc muốn xoá bộ phận “${deleting?.name ?? ''}”? Client sẽ không còn tô sáng bộ phận này.`}
        confirmLabel="Xoá bộ phận"
        destructive
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await remove.mutateAsync(deleting.id);
            toast.success('Đã xoá bộ phận.');
          } catch (error) {
            toast.error(describeApiError(error));
            throw error;
          }
        }}
      />
    </div>
  );
}
