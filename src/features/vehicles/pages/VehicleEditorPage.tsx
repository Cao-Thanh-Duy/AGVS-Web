import { LoaderCircle, RotateCcw } from 'lucide-react';
import { useParams } from 'react-router';

import { Button } from '@/components/ui/button';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useVehicle } from '../api/vehiclesApi';
import { BuiltInEditor } from '../components/BuiltInEditor';
import { VehicleEditor } from '../components/VehicleEditor';
import { isUploaded } from '../types';

/** Màn soạn xe / thiết bị: tự thêm (contract.54) soạn đủ; có sẵn chỉ đặt chấm ở Tìm hiểu xe (contract.64). */
export function VehicleEditorPage() {
  const { id = '' } = useParams();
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
  if (!isUploaded(vehicle.data)) return <BuiltInEditor key={id} vehicle={vehicle.data} />;
  return <VehicleEditor key={id} vehicle={vehicle.data} />;
}
