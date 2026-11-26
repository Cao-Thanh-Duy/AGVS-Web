import { MEDIA } from './media';

/** Xe có model 3D (xuất từ Unity, MEDIA.models). */
export type VehicleModelId = 'f16d' | 'f4d';

/** Thời gian xe xoay đủ một vòng trong khung 3D (màn đăng nhập đổi xe sau mỗi vòng, thanh tiến độ chạy theo). */
export const LAP_MS = 9_000;

/** Ảnh tách nền của xe: hiện khi chưa tải xong model, máy không vẽ được WebGL hoặc người dùng giảm chuyển động. */
export const VEHICLE_STILL: Record<VehicleModelId, string> = {
  f16d: MEDIA.vehicles.f16d.front34,
  f4d: MEDIA.vehicles.f4d.front34,
};

/** Mã xe của Backend (F16D, F4D) → model 3D; xe chưa có model thì undefined. */
export function vehicleModelId(code: string | null | undefined): VehicleModelId | undefined {
  const id = code?.toLowerCase();
  return id === 'f16d' || id === 'f4d' ? id : undefined;
}

/**
 * Ảnh tách nền của thiết bị kéo đẩy theo mã Backend (chưa có model 3D cho web). Cần kéo AERO 2011067 chưa có ảnh: chụp batchmode
 * ra sai màu vật liệu (26/11) — chụp lại trong Unity Editor rồi thêm vào MEDIA.vehicles.
 */
export function equipmentStill(code: string | null | undefined): string | undefined {
  switch (code) {
    case 'TOWBAR_HYDRO':
      return MEDIA.vehicles.towbarHydro.front34;
    case 'DOLLY_5FT':
      return MEDIA.vehicles.dolly.front34;
    default:
      return undefined;
  }
}
