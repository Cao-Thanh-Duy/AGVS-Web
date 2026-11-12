import { NativeSelect } from '@/components/ui/native-select';
import type { ScoringSettings } from '@/features/simulation-settings';
import { FormField } from '@/shared/components/FormField';

import { TIME_OF_DAY_LABELS, type TimeOfDay } from '../types';
import type { Draft, Errors } from '../utils/draft';

import { NumberField } from './NumberField';

interface EnvironmentStepProps {
  draft: Draft;
  scoring: ScoringSettings | undefined;
  speedCap: number;
  errors: Errors;
  readOnly: boolean;
  onChange: (patch: Partial<Draft>) => void;
}

/** W-08 bước 3: ban ngày / đêm, giới hạn thời gian, giới hạn tốc độ, ngưỡng đạt. Thời tiết chọn ở từng giai đoạn (bước 2). */
export function EnvironmentStep({
  draft,
  scoring,
  speedCap,
  errors,
  readOnly,
  onChange,
}: EnvironmentStepProps) {
  const time = scoring?.timeLimitMin;
  const pass = scoring?.passThreshold;
  return (
    <fieldset disabled={readOnly} className="grid max-w-2xl gap-5 sm:grid-cols-2">
      <FormField id="ex-tod" label="Thời điểm trong ngày">
        <NativeSelect
          value={draft.timeOfDay}
          onChange={(e) => onChange({ timeOfDay: e.target.value as TimeOfDay })}
        >
          {(Object.keys(TIME_OF_DAY_LABELS) as TimeOfDay[]).map((t) => (
            <option key={t} value={t}>
              {TIME_OF_DAY_LABELS[t]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField
        id="ex-time"
        label="Giới hạn thời gian (phút)"
        error={errors['timeLimitMin']}
        hint={time ? `Từ ${time.min} đến ${time.max} phút.` : undefined}
      >
        <NumberField
          id="ex-time"
          value={draft.timeLimitMin}
          onChange={(v) => onChange({ timeLimitMin: v ?? Number.NaN })}
        />
      </FormField>
      <FormField
        id="ex-speed"
        label="Giới hạn tốc độ (km/h)"
        error={errors['speedLimitKmh']}
        hint={`Tối đa ${speedCap} km/h theo vùng của các kịch bản đã chọn.`}
      >
        <NumberField
          id="ex-speed"
          value={draft.speedLimitKmh}
          onChange={(v) => onChange({ speedLimitKmh: v ?? Number.NaN })}
        />
      </FormField>
      <FormField
        id="ex-pass"
        label="Ngưỡng đạt (điểm)"
        error={errors['passThreshold']}
        hint={pass ? `Từ ${pass.min} đến ${pass.max} điểm.` : undefined}
      >
        <NumberField
          id="ex-pass"
          value={draft.passThreshold}
          onChange={(v) => onChange({ passThreshold: v ?? Number.NaN })}
        />
      </FormField>
    </fieldset>
  );
}
