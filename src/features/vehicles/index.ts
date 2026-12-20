// Public API của feature vehicles — nơi khác chỉ import từ đây
export { VehiclesRoutes } from './pages/VehiclesRoutes';
// Danh sách xe cho bộ lọc / chọn xe của màn khác (W-05, W-07, W-08, dashboard): chỉ xe lái được, không gồm thiết bị kéo đẩy và phương tiện tự thêm
export { useDrivableVehicles as useVehicles } from './api/vehiclesApi';
// Mọi xe và thiết bị (không gồm thùng rác) kèm nhóm — trang Giáo trình gán giáo trình cho xe (contract.67)
export { useVehicles as useAllVehicles } from './api/vehiclesApi';
export { GROUP_LABELS, groupOf } from './types';
export type { Vehicle } from './types';
// Thông tin sơ bộ của xe (ảnh 3D, thông số, Tác dụng) — W-08 hiện khi chọn xe
export { VehicleBrief } from './components/VehicleBrief';
