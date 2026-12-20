import { BookOpen } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { useVehicles, VehicleBrief } from '@/features/vehicles';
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
  /** Mở panel Tham chiếu giáo trình; không có thì bài chưa lưu lần nào (chưa có phiên bản để tra). */
  onOpenReferences?: () => void;
  /** Số mục giáo trình bài đang trích (hiện trên nút), chưa tải xong thì bỏ trống. */
  referenceCount?: number;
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
  onOpenReferences,
  referenceCount,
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
        // UI issue #05: chỉ xem (duyệt bài, bài người khác) thì không hướng dẫn cách đổi xe
        hint={
          readOnly
            ? undefined
            : vehicleLocked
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
      {vehicleId ? <VehicleBrief vehicleId={vehicleId} /> : null}
      <FormField id="ex-objective" label="Mục tiêu học tập" error={errors['learningObjective']}>
        <Textarea
          rows={3}
          value={draft.learningObjective}
          disabled={readOnly}
          onChange={(e) => onChange({ learningObjective: e.target.value })}
        />
      </FormField>
      {/* Duy 27/11: không gõ quy trình tham chiếu — tham chiếu giáo trình của bài lấy từ kịch bản các giai đoạn */}
      <div className="flex flex-col gap-2.5 rounded-2xl bg-muted/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-0.5">
          <p className="text-sm font-medium">Tham chiếu giáo trình</p>
          <p className="text-xs text-muted-foreground">
            Lấy từ kịch bản của các giai đoạn (mục giáo trình của kịch bản, bước, quy tắc chấm), theo đúng bản
            giáo trình kịch bản được dựng.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenReferences}
          disabled={!onOpenReferences}
          title={
            onOpenReferences
              ? 'Xem các mục M-095 / M-096 bài này trích, theo từng giai đoạn, bước và quy tắc'
              : 'Lưu nháp bài lần đầu để xem tham chiếu giáo trình'
          }
          className="inline-flex h-10 flex-none cursor-pointer items-center gap-2 rounded-full bg-card pr-4 pl-1 text-sm font-medium whitespace-nowrap outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-card"
        >
          <span className="grid size-8 place-items-center rounded-full bg-secondary">
            <BookOpen className="size-4" aria-hidden />
          </span>
          Tham chiếu giáo trình
          {referenceCount !== undefined ? (
            <span className="text-muted-foreground">· {referenceCount}</span>
          ) : null}
        </button>
      </div>
    </div>
  );
}
