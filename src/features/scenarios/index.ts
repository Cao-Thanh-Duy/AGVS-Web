// Public API của feature scenarios — nơi khác chỉ import từ đây
export { ScenariosRoutes } from './pages/ScenariosRoutes';
// Cho W-08 (soạn bài): chọn kịch bản, xem tuyến / bước / sự cố
export { useFaultCatalogue, useScenario, useScenarioDetails, useScenarios } from './api/scenariosApi';
// Cho W-06 tab Điểm trừ theo kịch bản
export { useUpdateRulePenalties } from './api/scenariosApi';
export { GROUP_LABELS, TRIGGER_LABELS, ZONE_LABELS } from './types';
export type { ExerciseGroup, Scenario, ScenarioRuleOption, ScenarioSummary } from './types';
