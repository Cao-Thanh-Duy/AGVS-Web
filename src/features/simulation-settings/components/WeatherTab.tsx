import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { ActiveStatusBadge } from '@/shared/components/ActiveStatusBadge';
import { DataTable, type DataTableColumn } from '@/shared/components/DataTable';
import { MessageDialog } from '@/shared/components/MessageDialog';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useUpdateWeatherPreset, useWeatherPresets } from '../api/settingsApi';
import { INTENSITY_LABELS, WEATHER_LABELS, type WeatherPreset, type WeatherPresetInput } from '../types';

import { WeatherPresetDialog } from './WeatherPresetDialog';

/** W-06 tab Weather presets (SRS 3.5.2): thêm, sửa, ngừng dùng / dùng lại. */
export function WeatherTab() {
  const presets = useWeatherPresets();
  const update = useUpdateWeatherPreset();
  const [editing, setEditing] = useState<WeatherPreset | null>(null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<{ title: string; description: string } | null>(null);

  async function toggle(p: WeatherPreset) {
    const input: WeatherPresetInput = {
      name: p.name,
      weather: p.weather,
      intensity: p.intensity,
      visibilityM: p.visibilityM,
      surfaceFriction: p.surfaceFriction,
      status: p.status,
    };
    try {
      await update.mutateAsync({
        id: p.id,
        body: { ...input, status: p.status === 'ACTIVE' ? 'RETIRED' : 'ACTIVE' },
      });
      toast.success('Đã lưu thành công.'); // MSG-09
    } catch (error) {
      const api = toApiError(error);
      if (api?.code === 'IN_USE') {
        const count = api.details.find((d) => d.field === 'count')?.message ?? 'một số';
        setMessage({
          title: 'Không thể ngừng dùng thời tiết',
          description: `Thời tiết này đang dùng trong ${count} bài tập đã duyệt nên không thể ngừng dùng.`, // MSG-65
        });
        return;
      }
      toast.error(describeApiError(error));
    }
  }

  const columns: DataTableColumn<WeatherPreset>[] = [
    { key: 'name', header: 'Tên', cell: (p) => <span className="font-medium">{p.name}</span> },
    {
      key: 'weather',
      header: 'Thời tiết',
      cell: (p) => `${WEATHER_LABELS[p.weather]}${p.intensity ? ` · ${INTENSITY_LABELS[p.intensity]}` : ''}`,
    },
    {
      key: 'visibility',
      header: 'Tầm nhìn',
      cell: (p) => `${p.visibilityM.toLocaleString('vi-VN')} m`,
      className: 'font-mono',
    },
    {
      key: 'friction',
      header: 'Ma sát',
      cell: (p) => p.surfaceFriction.toLocaleString('vi-VN', { minimumFractionDigits: 2 }),
      className: 'font-mono',
    },
    { key: 'status', header: 'Trạng thái', cell: (p) => <ActiveStatusBadge status={p.status} /> },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'text-right',
      cell: (p) => (
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditing(p);
              setOpen(true);
            }}
            aria-label={`Sửa ${p.name}`}
          >
            Sửa
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={update.isPending}
            onClick={() => void toggle(p)}
            aria-label={`${p.status === 'ACTIVE' ? 'Ngừng dùng' : 'Dùng lại'} ${p.name}`}
          >
            {p.status === 'ACTIVE' ? 'Ngừng dùng' : 'Dùng lại'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-sm text-muted-foreground">
          Thời tiết dựng sẵn để chọn khi soạn bài. Thời tiết đang dùng trong bài đã duyệt không ngừng dùng
          được.
        </p>
        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus aria-hidden /> Thêm thời tiết
        </Button>
      </div>
      <DataTable
        caption="Thời tiết dựng sẵn"
        columns={columns}
        rows={presets.data}
        getRowId={(p) => p.id}
        loading={presets.isPending}
        error={presets.isError ? describeApiError(presets.error) : null}
        emptyMessage="Chưa có thời tiết nào."
      />
      <WeatherPresetDialog open={open} preset={editing} onOpenChange={setOpen} />
      <MessageDialog message={message} onClose={() => setMessage(null)} />
    </div>
  );
}
