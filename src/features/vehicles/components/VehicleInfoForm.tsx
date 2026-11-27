import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray, useForm, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';

import { useUpdateVehicle } from '../api/vehiclesApi';
import { CATEGORY_LABELS, isDrivable, type VehicleDetail } from '../types';

const schema = z.object({
  name: z.string().trim().min(1, 'Ô Tên xe là bắt buộc.').max(100, 'Tên xe dài tối đa 100 ký tự.'),
  manufacturer: z.string().trim().max(100, 'Hãng sản xuất dài tối đa 100 ký tự.'),
  specifications: z.array(
    z.object({
      label: z.string().trim().min(1, 'Nhập tên thông số.'),
      value: z.string().trim().min(1, 'Nhập giá trị kèm đơn vị.'),
      manualSection: z.string().trim(),
    }),
  ),
  guidelines: z.string(),
});
type FormValues = z.infer<typeof schema>;

function toForm(v: VehicleDetail): FormValues {
  return {
    name: v.name,
    manufacturer: v.manufacturer ?? '',
    specifications: v.specifications.map((s) => ({
      label: s.label,
      value: s.value,
      manualSection: s.manualSection ?? '',
    })),
    guidelines: v.guidelines ?? '',
  };
}

const emptyToNull = (s: string) => (s.trim() === '' ? null : s.trim());

/** W-04 tab Information (SRS 3.4.1): mã, nhóm, asset 3D chỉ đọc; tên, hãng, bảng thông số, hướng dẫn sửa được. */
export function VehicleInfoForm({ vehicle }: { vehicle: VehicleDetail }) {
  // Thiết bị kéo đẩy (cần kéo, dolly) dùng cùng form với xe, chỉ đổi chữ
  const noun = isDrivable(vehicle.category) ? 'xe' : 'thiết bị';
  const update = useUpdateVehicle(vehicle.id);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toForm(vehicle) });
  const specs = useFieldArray({ control, name: 'specifications' });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const saved = await update.mutateAsync({
        name: values.name.trim(),
        manufacturer: emptyToNull(values.manufacturer),
        specifications: values.specifications.map((s) => ({
          label: s.label.trim(),
          value: s.value.trim(), // đơn vị là một phần giá trị, giữ nguyên như nhập (SRS 3.4.1)
          manualSection: emptyToNull(s.manualSection),
        })),
        guidelines: emptyToNull(values.guidelines),
        rowVersion: vehicle.rowVersion,
      });
      reset(toForm(saved));
      toast.success('Đã lưu thành công.'); // MSG-09
    } catch (error) {
      const byField = fieldErrors(error);
      for (const [field, message] of Object.entries(byField)) {
        setError(field as FieldPath<FormValues>, { message });
      }
      setFormError(describeApiError(error));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <dl className="grid gap-4 rounded-lg border border-border bg-muted/40 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <ReadOnly label={`Mã ${noun}`} value={vehicle.code} mono />
        <ReadOnly label={`Nhóm ${noun}`} value={CATEGORY_LABELS[vehicle.category]} />
        <ReadOnly label="Asset 3D" value={vehicle.modelAssetKey} mono />
        <ReadOnly label="Giáo trình" value={vehicle.syllabusCode ?? '—'} mono />
        <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-4">
          Các mục trên do nhóm phát triển đặt cùng bản client, Portal chỉ xem.
        </p>
      </dl>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="vehicle-name" label={`Tên ${noun}`} error={errors.name?.message}>
          <Input {...register('name')} autoComplete="off" />
        </FormField>
        <FormField id="vehicle-manufacturer" label="Hãng sản xuất" error={errors.manufacturer?.message}>
          <Input {...register('manufacturer')} autoComplete="off" />
        </FormField>
      </div>

      <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0">
        <legend className="mb-1 text-sm font-medium">Thông số kỹ thuật</legend>
        <p className="text-xs text-muted-foreground">
          Ghi đơn vị ngay trong giá trị (vd. “8,27 bar (120 psi)”). Bản mô phỏng hiện đúng như nhập ở mục Tổng
          quan của màn tìm hiểu xe; tên xe hiện trên thẻ chọn xe. Học viên thấy nội dung mới khi về Main Menu,
          không cần mở lại bản mô phỏng.
        </p>
        {specs.fields.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
            Chưa có thông số nào.
          </p>
        ) : (
          <div className="grid gap-3">
            {specs.fields.map((field, i) => (
              <div
                key={field.id}
                className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_1fr_8rem_auto] sm:items-start sm:border-0 sm:p-0"
              >
                <FormField
                  id={`spec-${i}-label`}
                  label="Thông số"
                  className="sm:[&>label]:sr-only"
                  error={errors.specifications?.[i]?.label?.message}
                >
                  <Input {...register(`specifications.${i}.label`)} placeholder="Áp suất lốp" />
                </FormField>
                <FormField
                  id={`spec-${i}-value`}
                  label="Giá trị (kèm đơn vị)"
                  className="sm:[&>label]:sr-only"
                  error={errors.specifications?.[i]?.value?.message}
                >
                  <Input {...register(`specifications.${i}.value`)} placeholder="8,27 bar (120 psi)" />
                </FormField>
                <FormField
                  id={`spec-${i}-section`}
                  label="Mục giáo trình"
                  className="sm:[&>label]:sr-only"
                  error={errors.specifications?.[i]?.manualSection?.message}
                >
                  <Input
                    {...register(`specifications.${i}.manualSection`)}
                    placeholder="2.3.2.6"
                    className="font-mono"
                  />
                </FormField>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="justify-self-end"
                  onClick={() => specs.remove(i)}
                  aria-label={`Xoá thông số ${i + 1}`}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
            ))}
          </div>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => specs.append({ label: '', value: '', manualSection: '' })}
        >
          <Plus aria-hidden /> Thêm thông số
        </Button>
      </fieldset>

      <FormField
        id="vehicle-guidelines"
        label="Hướng dẫn vận hành"
        hint={`Hiển thị trong màn tìm hiểu ${noun} của client.`}
        error={errors.guidelines?.message}
      >
        <Textarea {...register('guidelines')} rows={6} />
      </FormField>

      {formError ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={update.isPending}>
          {update.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Lưu thông tin
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!isDirty || update.isPending}
          onClick={() => {
            reset(toForm(vehicle));
            setFormError(null);
          }}
        >
          Huỷ thay đổi
        </Button>
      </div>
    </form>
  );
}

function ReadOnly({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="grid gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={mono ? 'font-mono text-sm' : 'text-sm'}>{value}</dd>
    </div>
  );
}
