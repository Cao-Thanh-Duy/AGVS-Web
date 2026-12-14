import { LoaderCircle, RotateCcw } from 'lucide-react';
import { Navigate, useParams } from 'react-router';

import { Button } from '@/components/ui/button';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';

import { useVehicle } from '../api/vehiclesApi';
import { VehicleEditor } from '../components/VehicleEditor';
import { isUploaded } from '../types';

/** Màn soạn xe / thiết bị tự thêm (contract.54). */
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
  // Xe, thiết bị có sẵn không soạn được ở đây: về trang thông tin của nó
  if (!isUploaded(vehicle.data)) return <Navigate to={`${ROUTES.vehicles}?vehicle=${id}`} replace />;
  return <VehicleEditor key={id} vehicle={vehicle.data} />;
}
