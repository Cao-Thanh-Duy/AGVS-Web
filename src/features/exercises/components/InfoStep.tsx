import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { useVehicles } from '@/features/vehicles';
import { FormField } from '@/shared/components/FormField';

import type { Draft, Errors } from '../utils/draft';

interface InfoStepProps {
  draft: Draft;
  vehicleId: string;
  /** Đã có giai đoạn thì không đổi xe được (mọi giai đoạn cùng xe, BR-37). */
  vehicleLocked: boolean;
  errors: Errors;
  readOnly: boolean;
  onChange: (patch: Partial<Draft>) => void;
  onVehicleChange: (vehicleId: string) => void;
}

/** W-08 bước 1: tên, mục tiêu học tập, quy trình tham chiếu; xe chỉ để lọc kịch bản ở bước 2 (không gửi lên). */
export function InfoStep({
  draft,
  vehicleId,
  vehicleLocked,
  errors,
  readOnly,
  onChange,
  onVehicleChange,
}: InfoStepProps) {
  const vehicles = useVehicles();
  const active = (vehicles.data ?? []).filter((v) => v.status === 'ACTIVE');
  return (
    <div className="grid max-w-2xl gap-5">
      <FormField id="ex-name" label="Tên bài tập" error={errors['name']}>
        <Input
          value={draft.name}
          disabled={readOnly}
          onChange={(e) => onChange({ name: e.target.value })}
          autoComplete="off"
        />
      </FormField>
      <FormField
        id="ex-vehicle"
        label="Xe"
        error={errors['vehicleId']}
        hint={
          vehicleLocked
            ? 'Mọi giai đoạn phải cùng xe. Xoá hết giai đoạn ở bước 2 nếu muốn đổi xe.'
            : 'Chỉ dùng để lọc kịch bản ở bước 2; xe của bài là xe của các kịch bản đã chọn.'
        }
      >
        <NativeSelect
          value={vehicleId}
          disabled={readOnly || vehicleLocked}
          onChange={(e) => onVehicleChange(e.target.value)}
        >
          <option value="">Chọn xe…</option>
          {active.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} ({v.code})
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField id="ex-objective" label="Mục tiêu học tập" error={errors['learningObjective']}>
        <Textarea
          rows={3}
          value={draft.learningObjective}
          disabled={readOnly}
          onChange={(e) => onChange({ learningObjective: e.target.value })}
        />
      </FormField>
      <FormField
        id="ex-reference"
        label="Quy trình tham chiếu"
        error={errors['referenceProcedure']}
        hint="Giáo trình và mục, vd. VJC-VJAA-M-096 mục 7.4."
      >
        <Input
          value={draft.referenceProcedure}
          disabled={readOnly}
          onChange={(e) => onChange({ referenceProcedure: e.target.value })}
          autoComplete="off"
        />
      </FormField>
    </div>
  );
}
