import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray, useForm, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';

import { useUpdateVehicle } from '../api/vehiclesApi';
import { useVehicleTypes } from '../api/authoringApi';
import { groupOf, isUploaded, type VehicleDetail } from '../types';

const schema = z.object({
  typeId: z.string(),
  name: z.string().trim().min(1, 'Ô Tên là bắt buộc.').max(100, 'Tên dài tối đa 100 ký tự.'),
  specifications: z.array(
    z.object({
      label: z.string().trim().min(1, 'Nhập tên thông số.'),
      value: z.string().trim().min(1, 'Nhập giá trị kèm đơn vị.'),
      manualSection: z.string().trim(),
    }),
  ),
  overview: z.object({
    summary: z.string().max(1000, 'Tối đa 1000 ký tự.'),
    location: z.string().max(1000, 'Tối đa 1000 ký tự.'),
    usage: z.string().max(1000, 'Tối đa 1000 ký tự.'),
    inspection: z.string().max(1000, 'Tối đa 1000 ký tự.'),
    safetyNote: z.string().max(1000, 'Tối đa 1000 ký tự.'),
  }),
});
type FormValues = z.infer<typeof schema>;

function toForm(v: VehicleDetail): FormValues {
  return {
    typeId: v.type?.id ?? '',
    name: v.name,
    specifications: v.specifications.map((s) => ({
      label: s.label,
      value: s.value,
      manualSection: s.manualSection ?? '',
    })),
    overview: {
      summary: v.overview?.summary ?? '',
      location: v.overview?.location ?? '',
      usage: v.overview?.usage ?? '',
      inspection: v.overview?.inspection ?? '',
      safetyNote: v.overview?.safetyNote ?? '',
    },
  };
}

const emptyToNull = (s: string) => (s.trim() === '' ? null : s.trim());

/** 5 mục chữ bảng Tổng quan ở màn Tìm hiểu xe của bản mô phỏng (Duy 09/12). */
const OVERVIEW_FIELDS = [
  { key: 'summary', label: 'Tác dụng' },
  { key: 'location', label: 'Vị trí & nhận dạng' },
  { key: 'usage', label: 'Cách sử dụng' },
  { key: 'inspection', label: 'Kiểm tra trước ca' },
  { key: 'safetyNote', label: 'Lưu ý an toàn' },
] as const;

/**
 * W-04 tab Information (SRS 3.4.1): mã, nhóm, asset 3D chỉ đọc; tên, bảng thông số, chữ Tổng quan sửa được.
 * Hãng sản xuất và hướng dẫn vận hành bỏ khỏi Portal (Duy 09/12: bản mô phỏng không hiện) — gửi lại giá trị đang có.
 */
export function VehicleInfoForm({ vehicle }: { vehicle: VehicleDetail }) {
  // Thiết bị kéo đẩy (cần kéo, dolly) dùng cùng form với xe, chỉ đổi chữ
  const noun = groupOf(vehicle) === 'VEHICLE' ? 'xe' : 'thiết bị';
  const uploaded = isUploaded(vehicle);
  const types = useVehicleTypes();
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
        manufacturer: vehicle.manufacturer ?? null,
        specifications: values.specifications.map((s) => ({
          label: s.label.trim(),
          value: s.value.trim(), // đơn vị là một phần giá trị, giữ nguyên như nhập (SRS 3.4.1)
          manualSection: emptyToNull(s.manualSection),
        })),
        guidelines: vehicle.guidelines ?? null,
        overview: {
          summary: emptyToNull(values.overview.summary),
          location: emptyToNull(values.overview.location),
          usage: emptyToNull(values.overview.usage),
          inspection: emptyToNull(values.overview.inspection),
          safetyNote: emptyToNull(values.overview.safetyNote),
        },
        rowVersion: vehicle.rowVersion,
        typeId: uploaded ? values.typeId || null : null, // phương tiện có sẵn: loại do nhóm phát triển đặt
      });
      reset(toForm(saved));
      toast.success('Đã lưu thành công. Bản mô phỏng đang mở sẽ cập nhật ngay.'); // MSG-09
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
        {uploaded ? null : <ReadOnly label={`Nhóm ${noun}`} value={vehicle.type?.name ?? '—'} />}
        {uploaded ? (
          <ReadOnly label="Bộ phận" value={String(vehicle.components.length)} mono />
        ) : (
          <>
            <ReadOnly label="Asset 3D" value={vehicle.modelAssetKey} mono />
            <ReadOnly label="Giáo trình" value={vehicle.syllabusCode ?? '—'} mono />
            <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-4">
              Các mục trên do nhóm phát triển đặt cùng bản client, Portal chỉ xem.
            </p>
          </>
        )}
      </dl>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="vehicle-name" label={`Tên ${noun}`} error={errors.name?.message}>
          <Input {...register('name')} autoComplete="off" />
        </FormField>
        {uploaded ? (
          <FormField id="vehicle-type" label={`Loại ${noun}`}>
            <NativeSelect {...register('typeId')} disabled={types.isPending}>
              {(types.data ?? (vehicle.type ? [vehicle.type] : [])).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        ) : null}
      </div>

      <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0">
        <legend className="mb-1 text-sm font-medium">Thông số kỹ thuật</legend>
        <p className="text-xs text-muted-foreground">
          Ghi đơn vị ngay trong giá trị (vd. “8,27 bar (120 psi)”). Bản mô phỏng hiện đúng như nhập ở mục Tổng
          quan của màn tìm hiểu xe; tên xe hiện trên thẻ chọn xe. Bản mô phỏng đang mở nhận nội dung mới ngay
          khi lưu.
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
                  <Input {...register(`specifications.${i}.label`)} placeholder="Nhập tên thông số…" />
                </FormField>
                <FormField
                  id={`spec-${i}-value`}
                  label="Giá trị (kèm đơn vị)"
                  className="sm:[&>label]:sr-only"
                  error={errors.specifications?.[i]?.value?.message}
                >
                  <Input {...register(`specifications.${i}.value`)} placeholder="Nhập giá trị kèm đơn vị…" />
                </FormField>
                <FormField
                  id={`spec-${i}-section`}
                  label="Mục giáo trình"
                  className="sm:[&>label]:sr-only"
                  error={errors.specifications?.[i]?.manualSection?.message}
                >
                  <Input
                    {...register(`specifications.${i}.manualSection`)}
                    placeholder="Nhập mục…"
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

      <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0">
        <legend className="mb-1 text-sm font-medium">Tổng quan</legend>
        <p className="text-xs text-muted-foreground">
          Chữ bảng Tổng quan ở màn tìm hiểu {noun} của bản mô phỏng.{' '}
          {uploaded
            ? 'Mục để trống thì không hiện.'
            : 'Để trống mục nào thì bản mô phỏng dùng chữ có sẵn cho mục đó.'}
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {OVERVIEW_FIELDS.map((f) => (
            <FormField
              key={f.key}
              id={`vehicle-overview-${f.key}`}
              label={f.label}
              error={errors.overview?.[f.key]?.message}
            >
              <Textarea {...register(`overview.${f.key}`)} rows={4} />
            </FormField>
          ))}
        </div>
      </fieldset>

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
