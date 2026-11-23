import { Component, lazy, Suspense, useState, type ReactNode } from 'react';

import { VEHICLE_STILL, type VehicleModelId } from '@/shared/constants/vehicleModels';
import { cn } from '@/shared/utils/cn';

// three.js nặng: tách chunk riêng, chỉ nạp khi trang thật sự vẽ khung 3D
const VehicleModelStage = lazy(() =>
  import('./VehicleModelStage').then((m) => ({ default: m.VehicleModelStage })),
);

/** WebGL lỗi (máy cũ, driver) thì hiện ảnh tách nền thay vì khung trống. Error boundary bắt buộc là class. */
class StageBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface VehicleModelViewProps {
  vehicle: VehicleModelId;
  onLap?: () => void;
  active?: boolean;
  /** Lớp cho ảnh tĩnh dự phòng (độ đệm quanh xe). */
  stillClassName?: string;
}

/** Model 3D xe xoay tròn, tự rơi về ảnh tách nền khi đang tải, WebGL lỗi hoặc người dùng giảm chuyển động. */
export function VehicleModelView({ vehicle, onLap, active, stillClassName }: VehicleModelViewProps) {
  const [still] = useState(prefersReducedMotion);
  const image = (
    <img src={VEHICLE_STILL[vehicle]} alt="" className={cn('size-full object-contain p-6', stillClassName)} />
  );
  if (still) return image;
  return (
    <StageBoundary fallback={image}>
      <Suspense fallback={image}>
        <VehicleModelStage vehicle={vehicle} onLap={onLap} active={active} />
      </Suspense>
    </StageBoundary>
  );
}
