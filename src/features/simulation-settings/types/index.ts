import type { Schema } from '@/types/api';

export type WeatherPreset = Schema<'WeatherPreset'>;
export type WeatherPresetInput = Schema<'WeatherPresetInput'>;
export type WeatherKind = Schema<'WeatherKind'>;
export type WeatherIntensity = Schema<'WeatherIntensity'>;
export type ScoringSettings = Schema<'ScoringSettings'>;
export type MistakeType = Schema<'MistakeType'>;
export type SpeedLimitSettings = Schema<'SpeedLimitSettings'>;
export type SpeedLimit = SpeedLimitSettings['limits'][number];

export const WEATHER_LABELS: Record<WeatherKind, string> = {
  CLEAR: 'Trời quang',
  RAIN: 'Mưa',
  FOG: 'Sương mù',
};

export const INTENSITY_LABELS: Record<WeatherIntensity, string> = {
  LIGHT: 'Nhẹ',
  MODERATE: 'Vừa',
  HEAVY: 'Nặng',
};

/** Tên loại lỗi (rule_key của score_rules) hiện cho người dùng; mã lạ thì hiện nguyên mã. */
export const MISTAKE_LABELS: Record<MistakeType, string> = {
  COLLISION_CRITICAL: 'Va chạm tàu bay / người',
  COLLISION: 'Va chạm vật cản',
  OVERSPEED: 'Quá tốc độ',
  OFF_ROUTE: 'Lệch tuyến',
  STEP_MISSING: 'Bỏ sót bước',
  STEP_ORDER: 'Sai thứ tự bước',
  STOP_POSITION: 'Dừng sai vị trí',
  LIGHTS: 'Sai đèn',
  PARKING_BRAKE: 'Sai phanh tay',
  CHAIN_UNSTABLE: 'Dây xích / cần kéo không ổn định',
  TOW_ANGLE: 'Góc kéo vượt giới hạn',
  SIGNAL_IGNORED: 'Bỏ qua tín hiệu',
  DEFECT_NOT_REPORTED: 'Không báo hư hỏng',
  EMERGENCY_TIMEOUT: 'Xử lý sự cố quá chậm',
  TIME_LIMIT: 'Hết thời gian cả bài',
  STAGE_OVERTIME: 'Quá thời gian giai đoạn',
  OUT_OF_BOUNDS: 'Ra ngoài khu vực hoạt động',
  // Duy 09/12 (contract.45): loại lỗi Nguy hiểm riêng — bản mô phỏng ghi khi lỗi thường ở mức Nguy hiểm
  TOW_ANGLE_LIMIT: 'Gãy cần / góc kéo vượt giới hạn',
  CHAIN_JACKKNIFE: 'Gập đoàn moóc',
  UNDER_AIRCRAFT: 'Đi dưới thân / cánh tàu bay',
  HITCH_PIN_MISSING: 'Chạy khi chốt móc chưa cài',
  STOP_POSITION_FAIL: 'Đỗ sai chỗ không chỉnh lại',
  LEAVE_SEAT_RUNNING: 'Rời ghế khi máy còn nổ',
  UNSAFE_OPERATION: 'Thao tác nguy hiểm',
};

/** Loại lỗi luôn Nguy hiểm, điểm trừ cố định 100 — khoá ô Nguy hiểm và điểm trừ (khớp Backend `ReferenceData.AlwaysCriticalRules`). */
export const ALWAYS_CRITICAL: ReadonlySet<MistakeType> = new Set<MistakeType>([
  'COLLISION_CRITICAL',
  'OUT_OF_BOUNDS',
  'TOW_ANGLE_LIMIT',
  'CHAIN_JACKKNIFE',
  'UNDER_AIRCRAFT',
  'HITCH_PIN_MISSING',
  'STOP_POSITION_FAIL',
  'LEAVE_SEAT_RUNNING',
  'UNSAFE_OPERATION',
]);

/** Nhóm lỗi (contract.52): hệ số nhóm nhân vào điểm trừ của mọi loại lỗi trong nhóm. */
export type MistakeGroup = Schema<'MistakeGroupWeight'>['group'];
export const GROUP_LABELS: Record<MistakeGroup, string> = {
  SAFETY: 'An toàn',
  PROCEDURE: 'Quy trình',
  DRIVING: 'Kỹ năng lái',
  TIME: 'Thời gian',
};

/** Tên vùng tốc độ (SRS 3.5.4). */
export const ZONE_LABELS: Record<SpeedLimit['zoneOrState'], string> = {
  SERVICE_ROAD: 'Đường công vụ',
  NEAR_AIRCRAFT: 'Gần tàu bay',
  TOWBAR_APPROACH: 'Tiếp cận nối cần kéo',
  PUSHBACK: 'Đẩy lùi',
  UNLADEN: 'Không tải',
  LADEN: 'Có tải',
};

/** Mức độ lỗi (contract.21, Duy 25/11): suy từ điểm trừ, không chọn tay. Nguy hiểm = đánh rớt bài. */
export const SEVERITY_LABELS: Record<Schema<'Severity'>, string> = {
  MINOR: 'Nhẹ',
  MAJOR: 'Nặng',
  SEVERE: 'Rất nặng',
  SERIOUS: 'Nghiêm trọng',
  CRITICAL: 'Nguy hiểm',
};

/**
 * Mức độ theo điểm trừ — cùng thang với Backend (`SeverityScale`): 0–5 Nhẹ, 6–10 Nặng, 11–30 Rất nặng, ≥ 31 Nghiêm trọng (vẫn làm
 * tiếp); loại lỗi đánh dấu Nguy hiểm ở tab Quy tắc chấm điểm (va chạm tàu bay / người) luôn Nguy hiểm, đánh rớt bài.
 */
export function severityOf(penalty: number, dangerous: boolean): Schema<'Severity'> {
  if (dangerous) return 'CRITICAL';
  if (!(penalty > 5)) return 'MINOR';
  if (penalty <= 10) return 'MAJOR';
  if (penalty <= 30) return 'SEVERE';
  return 'SERIOUS';
}
