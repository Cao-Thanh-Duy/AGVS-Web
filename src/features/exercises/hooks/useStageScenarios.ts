import { useScenarioDetails, type Scenario } from '@/features/scenarios';

import type { ExerciseStageInput } from '../types';

/** Chi tiết các kịch bản của các giai đoạn (tuyến, bước, sự cố, vùng tốc độ) theo id. */
export function useStageScenarios(stages: readonly ExerciseStageInput[]): ReadonlyMap<string, Scenario> {
  const ids = [...new Set(stages.map((s) => s.scenarioId))];
  const results = useScenarioDetails(ids);
  const map = new Map<string, Scenario>();
  results.forEach((r, i) => {
    const id = ids[i];
    if (id && r.data) map.set(id, r.data);
  });
  return map;
}
