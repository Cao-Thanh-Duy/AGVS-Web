import { NativeSelect } from '@/components/ui/native-select';
import { Input } from '@/components/ui/input';
import { TRIGGER_LABELS } from '@/features/scenarios';
import { FormField } from '@/shared/components/FormField';

import type { Trigger, TriggerKind } from '../types';

import { NumberField } from './NumberField';

const KINDS = Object.keys(TRIGGER_LABELS) as TriggerKind[];

interface TriggerFieldsProps {
  id: string;
  value: Trigger;
  steps: readonly { order: number; instruction: string }[];
  error?: string;
  onChange: (value: Trigger) => void;
}

/** Điều kiện kích hoạt sự cố / đổi thời tiết: sau N giây, tại điểm trên tuyến hoặc khi tới bước (SRS 3.6.1). */
export function TriggerFields({ id, value, steps, error, onChange }: TriggerFieldsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
      <FormField id={`${id}-kind`} label="Kích hoạt">
        <NativeSelect
          value={value.kind}
          onChange={(e) =>
            onChange({
              kind: e.target.value as TriggerKind,
              seconds: null,
              routePositionCode: null,
              stepOrder: null,
            })
          }
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {TRIGGER_LABELS[k]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      {value.kind === 'TIME_SINCE_STAGE_START' ? (
        <FormField id={`${id}-value`} label="Số giây từ đầu giai đoạn" error={error}>
          <NumberField value={value.seconds} onChange={(seconds) => onChange({ ...value, seconds })} />
        </FormField>
      ) : value.kind === 'ROUTE_POSITION' ? (
        <FormField id={`${id}-value`} label="Mã điểm trên tuyến" error={error}>
          <Input
            value={value.routePositionCode ?? ''}
            onChange={(e) => onChange({ ...value, routePositionCode: e.target.value })}
            placeholder="PB-01-BEND-2"
            className="font-mono"
          />
        </FormField>
      ) : (
        <FormField id={`${id}-value`} label="Bước" error={error}>
          <NativeSelect
            value={value.stepOrder ?? ''}
            onChange={(e) =>
              onChange({ ...value, stepOrder: e.target.value === '' ? null : Number(e.target.value) })
            }
          >
            <option value="">Chọn bước…</option>
            {steps.map((s) => (
              <option key={s.order} value={s.order}>
                {s.order}. {s.instruction}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      )}
    </div>
  );
}
