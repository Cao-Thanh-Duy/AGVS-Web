import { ArrowLeft, LoaderCircle, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';

import { Button } from '@/components/ui/button';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useVehicle } from '../api/vehiclesApi';
import { BuiltInEditor } from '../components/BuiltInEditor';
import { ManageTabs } from '../components/ManageTabs';
import { VehicleEditor } from '../components/VehicleEditor';
import { VehicleInfoForm } from '../components/VehicleInfoForm';
import { VehicleStatusBadge } from '../components/VehicleStatusBadge';
import { isUploaded, nounOf, type VehicleDetail } from '../types';

/**
 * Màn Quản lý xe / thiết bị (Duy 18/12): phần Thông tin (tên, thông số, chữ Tổng quan) và phần Bộ phận — xe tự thêm soạn đủ model / bộ phận /
 * hoạt động (contract.54), xe có sẵn sửa chữ bộ phận, hiện / ẩn, chấm ở Tìm hiểu xe (contract.64). W-04 chỉ xem kết quả.
 */
export function VehicleEditorPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const tab = params.get('tab') === 'info' ? 'info' : 'parts';
  const vehicle = useVehicle(id);

  if (vehicle.isPending)
    return (
      <StateBox>
        <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải…
      </StateBox>
    );
  if (vehicle.isError)
    return (
      <StateBox tone="error">
        {describeApiError(vehicle.error)}
        <Button variant="outline" size="sm" onClick={() => void vehicle.refetch()}>
          <RotateCcw aria-hidden /> Thử lại
        </Button>
      </StateBox>
    );
  const tabs = <ManageTabs vehicle={vehicle.data} tab={tab} />;
  if (tab === 'info') return <InfoManager vehicle={vehicle.data} tabs={tabs} />;
  if (!isUploaded(vehicle.data)) return <BuiltInEditor key={id} vehicle={vehicle.data} tabs={tabs} />;
  return <VehicleEditor key={id} vehicle={vehicle.data} tabs={tabs} />;
}

function InfoManager({ vehicle, tabs }: { vehicle: VehicleDetail; tabs: ReactNode }) {
  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to={`${ROUTES.vehicles}?vehicle=${vehicle.id}`}
            aria-label={`Về thông tin ${nounOf(vehicle)}`}
            title={`Về thông tin ${nounOf(vehicle)}`}
            className="grid size-9 shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </Link>
          <h1 className="min-w-0 truncate text-lg font-semibold tracking-tight">{vehicle.name}</h1>
          <VehicleStatusBadge status={vehicle.status} />
        </div>
        {tabs}
      </header>
      <div className="max-w-5xl rounded-2xl border border-border bg-card p-5">
        {/* key theo rowVersion: lưu xong hoặc có bản mới thì form nạp lại từ dữ liệu máy chủ */}
        <VehicleInfoForm key={vehicle.rowVersion} vehicle={vehicle} />
      </div>
    </div>
  );
}
