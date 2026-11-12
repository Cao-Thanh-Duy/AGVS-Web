import type { Scenario } from '@/features/scenarios';
import type { ScoringSettings, WeatherPreset } from '@/features/simulation-settings';
import { StateBox } from '@/shared/components/StateBox';

import type { ExerciseStageInput } from '../types';
import { newStage, renumber, type Draft, type Errors } from '../utils/draft';

import { ScenarioPicker } from './ScenarioPicker';
import { StageCard } from './StageCard';

interface StagesStepProps {
  draft: Draft;
  vehicleId: string;
  scenarios: ReadonlyMap<string, Scenario>;
  presets: readonly WeatherPreset[];
  scoring: ScoringSettings | undefined;
  errors: Errors;
  readOnly: boolean;
  onStagesChange: (stages: ExerciseStageInput[]) => void;
}

/** W-08 bước 2: chọn kịch bản, sắp thứ tự giai đoạn, chỉnh từng giai đoạn (SRS 3.6.1). */
export function StagesStep({
  draft,
  vehicleId,
  scenarios,
  presets,
  scoring,
  errors,
  readOnly,
  onStagesChange,
}: StagesStepProps) {
  const { stages } = draft;
  function move(index: number, delta: -1 | 1) {
    const next = [...stages];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(index + delta, 0, item);
    onStagesChange(renumber(next));
  }
  return (
    <div className="grid min-w-0 gap-5">
      {errors['stages'] ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errors['stages']}
        </p>
      ) : null}
      {stages.length === 0 ? (
        <StateBox>Chưa có giai đoạn nào. Chọn kịch bản bên dưới để thêm giai đoạn đầu tiên.</StateBox>
      ) : (
        <ol className="grid gap-4">
          {stages.map((s, i) => (
            <li key={`${s.scenarioId}-${i}`} className="min-w-0">
              <StageCard
                index={i}
                total={stages.length}
                stage={s}
                scenario={scenarios.get(s.scenarioId)}
                presets={presets}
                errors={errors}
                readOnly={readOnly}
                onChange={(stage) => onStagesChange(stages.map((x, j) => (j === i ? stage : x)))}
                onMove={(d) => move(i, d)}
                onRemove={() => onStagesChange(renumber(stages.filter((_, j) => j !== i)))}
              />
            </li>
          ))}
        </ol>
      )}
      {readOnly ? null : (
        <ScenarioPicker
          vehicleId={vehicleId}
          nextStageNumber={stages.length + 1}
          onAdd={(scenario) =>
            onStagesChange([
              ...stages,
              newStage(stages.length + 1, scenario, presets, scoring, draft.speedLimitKmh),
            ])
          }
        />
      )}
    </div>
  );
}
