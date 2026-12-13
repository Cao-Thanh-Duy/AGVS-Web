// Public API của feature simulation-settings — nơi khác chỉ import từ đây
export { SimulationSettingsPage } from './pages/SimulationSettingsPage';
// Cho W-08 (soạn bài): thời tiết dựng sẵn, khoảng điểm trừ / ngưỡng đạt / thời gian
export { useScoreRules, useWeatherPresets } from './api/settingsApi';
export {
  GROUP_LABELS,
  MISTAKE_LABELS,
  SEVERITY_LABELS,
  WEATHER_LABELS,
  ZONE_LABELS as SPEED_ZONE_LABELS,
  severityOf,
} from './types';
export type { MistakeGroup, MistakeType, ScoringSettings, WeatherPreset } from './types';
