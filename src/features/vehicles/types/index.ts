import type { Schema } from '@/types/api';

export type Vehicle = Schema<'Vehicle'>;
export type VehicleDetail = Schema<'VehicleDetail'>;
/** ACTIVE / RETIRED; DRAFT chỉ có ở phương tiện tự thêm, chưa đưa vào sử dụng. */
export type VehicleStatus = Schema<'VehicleStatus'>;
export type ActiveStatus = Schema<'ActiveStatus'>;
export type VehicleType = Schema<'VehicleType'>;
export type VehicleTypeInput = Schema<'VehicleTypeInput'>;
export type VehicleGroup = Schema<'VehicleGroup'>;
export type CreateVehicleRequest = Schema<'CreateVehicleRequest'>;
export type VehicleModel = Schema<'VehicleModel'>;
/** Bộ phận đọc từ node P_ của model theo quy ước (contract.58). */
export type VehiclePart = Schema<'VehiclePart'>;
export type ExtractStructureResult = Schema<'ExtractStructureResult'>;
export type ModelInspection = Schema<'ModelInspection'>;
export type VehicleReadiness = Schema<'VehicleReadiness'>;
export type ActivateModelRequest = Schema<'ActivateModelRequest'>;
export type ComponentTreeItem = Schema<'ComponentTreeRequest'>['items'][number];
export type SpecificationItem = Schema<'SpecificationItem'>;
export type VehicleComponent = Schema<'VehicleComponent'>;
export type VehicleComponentInput = Schema<'VehicleComponentInput'>;
export type ComponentZone = VehicleComponentInput['zone'];
export type UpdateVehicleRequest = Schema<'UpdateVehicleRequest'>;

/** Tab của W-04 = tab ở S-02 của bản mô phỏng. */
export const GROUP_LABELS: Record<VehicleGroup, string> = {
  VEHICLE: 'Xe',
  EQUIPMENT: 'Thiết bị kéo đẩy',
};

/** Nhóm theo loại phương tiện; loại chưa có (Backend cũ) thì theo lái được hay không. */
export function groupOf(v: Vehicle): VehicleGroup {
  return v.type?.group ?? (v.drivable ? 'VEHICLE' : 'EQUIPMENT');
}

/** Gọi đúng "xe" hay "thiết bị" trong câu cho người dùng (Duy 15/12): dolly, moóc, cần kéo không phải xe. */
export const GROUP_NOUNS: Record<VehicleGroup, string> = { VEHICLE: 'xe', EQUIPMENT: 'thiết bị' };

export const nounOf = (v: Vehicle): string => GROUP_NOUNS[groupOf(v)];

/** Training Manager tự tạo, model GLB tải lên: soạn được bộ phận, hoạt động. Còn lại gắn với bản mô phỏng, chỉ sửa chữ. */
export function isUploaded(v: Pick<Vehicle, 'modelSource'>): boolean {
  return v.modelSource === 'UPLOADED';
}

export const ZONE_LABELS: Record<ComponentZone, string> = {
  EXTERIOR: 'Ngoại thất',
  CABIN: 'Trong cabin',
  EXTERNAL_EQUIPMENT: 'Thiết bị đi kèm',
};

/** Giới hạn khớp Backend (VehicleModelOptions) — kiểm trước để không phải chờ tải lên mới biết. */
export const MAX_MODEL_BYTES = 50 * 1024 * 1024;
/** Cây bộ phận tối đa 3 cấp (VehicleRules.MaxDepth). */
export const MAX_DEPTH = 3;

export type ActionType = Schema<'ActionType'>;
export type ActionParam = Schema<'ActionParam'>;
export type ActionStep = Schema<'ActionStep'>;
export type StepMotion = Schema<'StepMotion'>;
export type ComponentAction = Schema<'ComponentAction'>;
export type ComponentActionInput = Schema<'ComponentActionInput'>;
/** [x, y, z] theo hệ của file GLB: mét, Y lên, +Z đầu xe, +X bên trái xe. */
export type Vector = Schema<'Vector3'>;
