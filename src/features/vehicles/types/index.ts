import type { Schema } from '@/types/api';

export type Vehicle = Schema<'Vehicle'>;
export type VehicleDetail = Schema<'VehicleDetail'>;
export type VehicleCategory = Schema<'VehicleCategory'>;
export type VehicleStatus = Schema<'ActiveStatus'>;
export type SpecificationItem = Schema<'SpecificationItem'>;
export type VehicleComponent = Schema<'VehicleComponent'>;
export type VehicleComponentInput = Schema<'VehicleComponentInput'>;
export type ComponentZone = VehicleComponentInput['zone'];
export type UpdateVehicleRequest = Schema<'UpdateVehicleRequest'>;

export const CATEGORY_LABELS: Record<VehicleCategory, string> = {
  BAGGAGE_TRACTOR: 'Xe đầu kéo hành lý',
  TOWBAR_TUG: 'Xe kéo đẩy tàu bay (towbar)',
  TOWBAR: 'Cần kéo đẩy tàu bay',
  DOLLY: 'Dolly hành lý',
};

/**
 * Xe lái được (F16D, F4D). Cần kéo (TOWBAR) và dolly (DOLLY) là thiết bị kéo đẩy: có bộ phận + thông số để tìm hiểu như Unity
 * (S-02 tab "Thiết bị kéo đẩy") nhưng không có kịch bản, tốc độ, bài tập — các màn chọn xe chỉ lấy xe lái được.
 */
export function isDrivable(category: VehicleCategory): boolean {
  return category === 'TOWBAR_TUG' || category === 'BAGGAGE_TRACTOR';
}

export const ZONE_LABELS: Record<ComponentZone, string> = {
  EXTERIOR: 'Ngoại thất',
  CABIN: 'Trong cabin',
  EXTERNAL_EQUIPMENT: 'Thiết bị đi kèm',
};
