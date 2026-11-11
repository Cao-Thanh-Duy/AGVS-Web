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
};

export const ZONE_LABELS: Record<ComponentZone, string> = {
  EXTERIOR: 'Ngoại thất',
  CABIN: 'Trong cabin',
  EXTERNAL_EQUIPMENT: 'Thiết bị đi kèm',
};
