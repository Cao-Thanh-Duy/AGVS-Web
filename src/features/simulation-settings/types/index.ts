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
  TIME_LIMIT: 'Quá thời gian',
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

/** Mức độ lỗi (tab Điểm trừ theo kịch bản); exercises có bảng riêng vì feature đó import feature này. */
export const SEVERITY_LABELS: Record<Schema<'Severity'>, string> = {
  MINOR: 'Nhẹ',
  MAJOR: 'Nặng',
  CRITICAL: 'Nghiêm trọng',
};
