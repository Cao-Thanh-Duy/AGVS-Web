import { CircleAlert, Info, LoaderCircle, Puzzle, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/features/portal';
import { ActiveStatusBadge } from '@/shared/components/ActiveStatusBadge';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { MessageDialog } from '@/shared/components/MessageDialog';
import { StateBox } from '@/shared/components/StateBox';
import { MEDIA } from '@/shared/constants/media';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';

import { useSetVehicleStatus, useVehicle, useVehicles } from '../api/vehiclesApi';
import { ComponentsTab } from '../components/ComponentsTab';
import { VehicleInfoForm } from '../components/VehicleInfoForm';
import { CATEGORY_LABELS, type Vehicle } from '../types';

const LAST_ACTIVE = {
  title: 'Không thể ngừng dùng xe',
  description: 'Phải còn ít nhất một xe đang dùng.', // MSG-27
};

type Tab = 'info' | 'components';

/** W-04 Vehicle Management (SRS 3.4.1, 3.4.2). Không có “Thêm xe”: xe do nhóm phát triển tạo cùng bản client. */
export function VehiclesPage() {
  const [params, setParams] = useSearchParams();
  const vehicles = useVehicles();
  const list = vehicles.data ?? [];
  const selectedId = params.get('vehicle') ?? list[0]?.id;
  const tab: Tab = params.get('tab') === 'components' ? 'components' : 'info';

  function select(id: string, nextTab: Tab = tab) {
    setParams({ vehicle: id, tab: nextTab }, { replace: true });
  }

  return (
    <>
      <PageHeader
        screen="W-04"
        title="Phương tiện"
        description="Thông tin và bộ phận của các xe trong client. Xe mới đến cùng bản phát hành client, Portal không thêm xe."
      />
      {vehicles.isPending ? (
        <StateBox>
          <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải danh sách xe…
        </StateBox>
      ) : vehicles.isError ? (
        <StateBox tone="error">
          {describeApiError(vehicles.error)}
          <Button variant="outline" size="sm" onClick={() => void vehicles.refetch()}>
            <RotateCcw aria-hidden /> Thử lại
          </Button>
        </StateBox>
      ) : list.length === 0 ? (
        <StateBox>Chưa có xe nào. Xe được tạo sẵn khi cài bản client.</StateBox>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
          <nav aria-label="Chọn xe" className="grid content-start gap-2">
            {list.map((v) => (
              <VehicleCard
                key={v.id}
                vehicle={v}
                selected={v.id === selectedId}
                onSelect={() => select(v.id)}
              />
            ))}
          </nav>
          {selectedId ? (
            <VehiclePanel
              key={selectedId}
              id={selectedId}
              tab={tab}
              onTabChange={(t) => select(selectedId, t)}
              activeCount={list.filter((v) => v.status === 'ACTIVE').length}
            />
          ) : null}
        </div>
      )}
    </>
  );
}

/** Ảnh cảnh quay Unity của từng xe. */
const VEHICLE_IMAGE: Record<string, string> = {
  F16D: MEDIA.scenes['f16d-push-close'].thumb,
  F4D: MEDIA.scenes['f4d-tow-front'].thumb,
};

function VehicleCard({
  vehicle,
  selected,
  onSelect,
}: {
  vehicle: Vehicle;
  selected: boolean;
  onSelect: () => void;
}) {
  const image = VEHICLE_IMAGE[vehicle.code];
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? 'true' : undefined}
      className={cn(
        'grid cursor-pointer gap-3 rounded-3xl border p-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
        selected
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-card hover:bg-muted',
      )}
    >
      <span className="block aspect-[16/9] overflow-hidden rounded-2xl bg-muted">
        {image ? <img src={image} alt="" className="size-full object-cover" loading="lazy" /> : null}
      </span>
      <span className="grid min-w-0 gap-1 px-1 pb-1">
        <span className="truncate text-base font-semibold">{vehicle.name}</span>
        <span className={cn('text-xs', selected ? 'text-on-ink-muted' : 'text-muted-foreground')}>
          <span className="font-mono">{vehicle.code}</span> · {CATEGORY_LABELS[vehicle.category]}
        </span>
        <ActiveStatusBadge status={vehicle.status} />
      </span>
    </button>
  );
}

interface VehiclePanelProps {
  id: string;
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  activeCount: number;
}

function VehiclePanel({ id, tab, onTabChange, activeCount }: VehiclePanelProps) {
  const vehicle = useVehicle(id);
  const setStatus = useSetVehicleStatus();
  const [confirmRetire, setConfirmRetire] = useState(false);
  const [message, setMessage] = useState<typeof LAST_ACTIVE | null>(null);

  if (vehicle.isPending) {
    return (
      <StateBox>
        <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải thông tin xe…
      </StateBox>
    );
  }
  if (vehicle.isError) {
    return (
      <StateBox tone="error">
        {describeApiError(vehicle.error)}
        <Button variant="outline" size="sm" onClick={() => void vehicle.refetch()}>
          <RotateCcw aria-hidden /> Thử lại
        </Button>
      </StateBox>
    );
  }

  const v = vehicle.data;
  const active = v.status === 'ACTIVE';

  async function retire() {
    try {
      await setStatus.mutateAsync({ id: v.id, status: 'RETIRED' });
      toast.success(`Đã ngừng dùng ${v.name}.`);
    } catch (error) {
      if (toApiError(error)?.code === 'LAST_ACTIVE_VEHICLE') {
        setConfirmRetire(false);
        setMessage(LAST_ACTIVE);
        return;
      }
      toast.error(describeApiError(error));
      throw error;
    }
  }

  async function reactivate() {
    try {
      await setStatus.mutateAsync({ id: v.id, status: 'ACTIVE' });
      toast.success(`${v.name} đã dùng lại.`);
    } catch (error) {
      toast.error(describeApiError(error));
    }
  }

  return (
    <section aria-labelledby="vehicle-title" className="grid content-start gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 id="vehicle-title" className="text-lg font-semibold">
            {v.name}
          </h2>
          <ActiveStatusBadge status={v.status} />
        </div>
        {active ? (
          <Button
            variant="outline"
            onClick={() => (activeCount <= 1 ? setMessage(LAST_ACTIVE) : setConfirmRetire(true))}
          >
            Ngừng dùng
          </Button>
        ) : (
          <Button variant="outline" onClick={() => void reactivate()} disabled={setStatus.isPending}>
            {setStatus.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
            Dùng lại
          </Button>
        )}
      </div>
      {!active ? (
        <p className="flex gap-2 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          Xe đang ngừng dùng: học viên không thấy xe này cùng kịch bản và bài tập của nó. Lịch sử phiên tập
          vẫn giữ.
        </p>
      ) : null}

      <Tabs value={tab} onValueChange={(t) => onTabChange(t as Tab)}>
        <TabsList>
          <TabsTrigger value="info">
            <Info aria-hidden /> Thông tin
          </TabsTrigger>
          <TabsTrigger value="components">
            <Puzzle aria-hidden /> Bộ phận
            <Badge variant="secondary">{v.components.length}</Badge>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="info">
          {/* key theo rowVersion: lưu xong hoặc có bản mới thì form nạp lại từ dữ liệu máy chủ */}
          <VehicleInfoForm key={v.rowVersion} vehicle={v} />
        </TabsContent>
        <TabsContent value="components">
          <ComponentsTab vehicle={v} />
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={confirmRetire}
        onOpenChange={setConfirmRetire}
        title="Ngừng dùng xe"
        description={`Bạn có chắc muốn ngừng dùng ${v.name}? Học viên sẽ không thấy xe này cùng kịch bản và bài tập của nó; bài đã giao còn mở vẫn hiện tới khi đóng.`}
        confirmLabel="Ngừng dùng"
        destructive
        onConfirm={retire}
      />
      <MessageDialog message={message} onClose={() => setMessage(null)} />
    </section>
  );
}
