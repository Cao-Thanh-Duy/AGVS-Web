import { lazy, Suspense, useCallback, useState } from 'react';

import { VEHICLE_STILL, type VehicleModelId } from '@/shared/constants/vehicleModels';
import { threeHost, useThreeHost } from '@/shared/three/threeHostStore';
import { cn } from '@/shared/utils/cn';

// three.js nặng: tách chunk riêng, chỉ nạp khi trang thật sự vẽ khung 3D
const VehicleModelStage = lazy(() =>
  import('./VehicleModelStage').then((m) => ({ default: m.VehicleModelStage })),
);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface VehicleModelViewProps {
  vehicle: VehicleModelId;
  onLap?: () => void;
  active?: boolean;
  /** Lớp cho ảnh tĩnh dự phòng (độ đệm quanh xe). */
  stillClassName?: string;
}

/**
 * Model 3D xe xoay tròn. Ảnh tách nền che chỗ tới khi model dựng xong; WebGL lỗi hoặc người dùng giảm chuyển động thì
 * chỉ hiện ảnh.
 */
export function VehicleModelView({ vehicle, onLap, active, stillClassName }: VehicleModelViewProps) {
  const [still] = useState(prefersReducedMotion);
  const failed = useThreeHost(threeHost.failed);
  const [readyFor, setReadyFor] = useState<VehicleModelId | null>(null);
  const onReady = useCallback(() => setReadyFor(vehicle), [vehicle]);
  const [broken, setBroken] = useState(false);
  const onError = useCallback(() => setBroken(true), []);
  const image = (
    <img src={VEHICLE_STILL[vehicle]} alt="" className={cn('size-full object-contain p-6', stillClassName)} />
  );
  if (still || failed || broken) return image;
  return (
    <div className="relative size-full">
      {readyFor === vehicle ? null : <div className="absolute inset-0">{image}</div>}
      <Suspense fallback={null}>
        <VehicleModelStage
          vehicle={vehicle}
          onLap={onLap}
          onReady={onReady}
          onError={onError}
          active={active}
        />
      </Suspense>
    </div>
  );
}
