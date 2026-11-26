// Public API của feature vehicles — nơi khác chỉ import từ đây
export { VehiclesPage } from './pages/VehiclesPage';
// Danh sách xe cho bộ lọc / chọn xe của màn khác (W-05, W-07, W-08, dashboard): chỉ xe lái được, không gồm thiết bị kéo đẩy
export { useDrivableVehicles as useVehicles } from './api/vehiclesApi';
export type { Vehicle } from './types';
