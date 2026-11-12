import type { Scenario } from '@/features/scenarios';
import type { WeatherPreset } from '@/features/simulation-settings';

import { TIME_OF_DAY_LABELS, type ExerciseValidationResult } from '../types';
import type { Draft } from '../utils/draft';

interface ReviewStepProps {
  draft: Draft;
  vehicleLabel: string;
  scenarios: ReadonlyMap<string, Scenario>;
  presets: readonly WeatherPreset[];
  /** Kết quả kiểm tra của Backend (MSG-49) nếu đã bấm Nộp duyệt / Kiểm tra. */
  validation: ExerciseValidationResult | null;
}

/** W-08 bước 5: xem lại toàn bộ trước khi lưu nháp hoặc nộp duyệt. */
export function ReviewStep({ draft, vehicleLabel, scenarios, presets, validation }: ReviewStepProps) {
  const preset = (id: string) => presets.find((p) => p.id === id)?.name ?? '—';
  return (
    <div className="grid max-w-3xl gap-5 text-sm">
      {validation && !validation.valid ? (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3">
          <p className="mb-2 font-medium text-destructive">Bài chưa đủ điều kiện nộp duyệt:</p>
          <ul className="grid list-disc gap-1 pl-5">
            {validation.problems.map((p, i) => (
              <li key={i}>{p.message}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
        <dt className="text-muted-foreground">Tên bài</dt>
        <dd className="font-medium">{draft.name}</dd>
        <dt className="text-muted-foreground">Xe</dt>
        <dd>{vehicleLabel}</dd>
        <dt className="text-muted-foreground">Mục tiêu</dt>
        <dd>{draft.learningObjective}</dd>
        <dt className="text-muted-foreground">Quy trình tham chiếu</dt>
        <dd>{draft.referenceProcedure}</dd>
        <dt className="text-muted-foreground">Môi trường</dt>
        <dd>
          {TIME_OF_DAY_LABELS[draft.timeOfDay]} · tối đa {draft.timeLimitMin} phút · {draft.speedLimitKmh}{' '}
          km/h · đạt từ {draft.passThreshold} điểm
        </dd>
      </dl>
      <ol className="grid gap-3">
        {draft.stages.map((s) => {
          const sc = scenarios.get(s.scenarioId);
          return (
            <li key={s.stageNumber} className="rounded-md border border-border p-3">
              <p className="font-medium">
                Giai đoạn {s.stageNumber}: {sc ? `${sc.code} · ${sc.name}` : '…'}
              </p>
              <p className="text-muted-foreground">
                Tuyến {s.routeCode} · thời tiết {preset(s.startWeatherPresetId)}
                {s.weatherChange ? ` → ${preset(s.weatherChange.presetId)}` : ''} · {s.rules.length} quy tắc
                chấm điểm · {s.requiredStepOrders.length} bước bắt buộc
                {s.fault ? ` · có sự cố` : ''}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
