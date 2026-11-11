import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';

import { useSaveComponent } from '../api/vehiclesApi';
import { ZONE_LABELS, type ComponentZone, type VehicleComponent } from '../types';

const ZONES = Object.keys(ZONE_LABELS) as ComponentZone[];

const required = (label: string) => z.string().trim().min(1, `Ô ${label} là bắt buộc.`); // MSG-06

const schema = z.object({
  code: z.string().trim(),
  name: required('Tên bộ phận'),
  location: required('Vị trí'),
  zone: z.enum(ZONES as [ComponentZone, ...ComponentZone[]]),
  function: required('Chức năng'),
  operation: z.string(),
  inspection: z.string(),
  safetyNote: z.string(),
  highlightKey: required('Highlight key').regex(/^\S+$/, 'Highlight key không chứa dấu cách.'),
  displayOrder: z
    .number({ error: 'Nhập số thứ tự.' })
    .int('Thứ tự là số nguyên.')
    .min(0, 'Thứ tự từ 0 trở lên.'),
});
type FormValues = z.infer<typeof schema>;

interface ComponentEditorDialogProps {
  vehicleId: string;
  /** Bộ phận đang sửa; null = thêm mới. */
  component: VehicleComponent | null;
  /** Mọi bộ phận của xe — kiểm tra trùng highlight key ngay trên form (MSG-08). */
  siblings: readonly VehicleComponent[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** P-08 Component Editor (SRS 3.4.2). */
export function ComponentEditorDialog(props: ComponentEditorDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto">
        {/* key: mở lại dialog thì form lấy dữ liệu mới, không giữ giá trị lần trước */}
        {props.open ? <ComponentForm key={props.component?.id ?? 'new'} {...props} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function toForm(c: VehicleComponent | null, nextOrder: number): FormValues {
  return {
    code: c?.code ?? '',
    name: c?.name ?? '',
    location: c?.location ?? '',
    zone: c?.zone ?? 'EXTERIOR',
    function: c?.function ?? '',
    operation: c?.operation ?? '',
    inspection: c?.inspection ?? '',
    safetyNote: c?.safetyNote ?? '',
    highlightKey: c?.highlightKey ?? '',
    displayOrder: c?.displayOrder ?? nextOrder,
  };
}

const emptyToNull = (s: string) => (s.trim() === '' ? null : s.trim());

function ComponentForm({ vehicleId, component, siblings, onOpenChange }: ComponentEditorDialogProps) {
  const save = useSaveComponent(vehicleId);
  const [formError, setFormError] = useState<string | null>(null);
  const nextOrder = siblings.reduce((max, c) => Math.max(max, c.displayOrder), 0) + 1;
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toForm(component, nextOrder) });
  const highlightKey = useWatch({ control, name: 'highlightKey' }).trim();
  const keyChanged = highlightKey !== '' && highlightKey !== component?.highlightKey;

  const duplicateMessage = (key: string) => `${key} đã tồn tại. Chọn highlight key khác.`; // MSG-08

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const key = values.highlightKey.trim();
    // Highlight key duy nhất trong một xe — so không phân biệt hoa thường để bắt cả lỗi gõ khác kiểu chữ
    if (siblings.some((c) => c.id !== component?.id && c.highlightKey.toLowerCase() === key.toLowerCase())) {
      setError('highlightKey', { message: duplicateMessage(key) });
      return;
    }
    try {
      await save.mutateAsync({
        componentId: component?.id,
        body: {
          code: emptyToNull(values.code),
          name: values.name.trim(),
          location: values.location.trim(),
          zone: values.zone,
          function: values.function.trim(),
          operation: emptyToNull(values.operation),
          inspection: emptyToNull(values.inspection),
          safetyNote: emptyToNull(values.safetyNote),
          highlightKey: key,
          displayOrder: values.displayOrder,
        },
      });
      toast.success('Đã lưu thành công.'); // MSG-09
      onOpenChange(false);
    } catch (error) {
      if (toApiError(error)?.code === 'DUPLICATE') {
        setError('highlightKey', { message: duplicateMessage(key) });
        return;
      }
      for (const [field, message] of Object.entries(fieldErrors(error))) {
        setError(field as FieldPath<FormValues>, { message });
      }
      setFormError(describeApiError(error));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{component ? `Sửa bộ phận “${component.name}”` : 'Thêm bộ phận'}</DialogTitle>
        <DialogDescription>
          Bộ phận hiện trong màn tìm hiểu xe 360° và chế độ học của client; client tô sáng mesh theo highlight
          key.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="component-name" label="Tên bộ phận" error={errors.name?.message}>
          <Input {...register('name')} autoComplete="off" />
        </FormField>
        <FormField id="component-code" label="Mã (không bắt buộc)" error={errors.code?.message}>
          <Input {...register('code')} placeholder="F16D-009" className="font-mono" autoComplete="off" />
        </FormField>
        <FormField id="component-location" label="Vị trí" error={errors.location?.message}>
          <Input {...register('location')} placeholder="Cabin bên trái, khung sau…" autoComplete="off" />
        </FormField>
        <FormField id="component-zone" label="Khu vực" error={errors.zone?.message}>
          <NativeSelect {...register('zone')}>
            {ZONES.map((z) => (
              <option key={z} value={z}>
                {ZONE_LABELS[z]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>

      <FormField id="component-function" label="Chức năng" error={errors.function?.message}>
        <Textarea {...register('function')} rows={2} />
      </FormField>
      <FormField id="component-operation" label="Cách dùng" error={errors.operation?.message}>
        <Textarea {...register('operation')} rows={3} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="component-inspection" label="Kiểm tra trước ca" error={errors.inspection?.message}>
          <Textarea {...register('inspection')} rows={2} />
        </FormField>
        <FormField id="component-safety" label="Lưu ý an toàn" error={errors.safetyNote?.message}>
          <Textarea {...register('safetyNote')} rows={2} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <FormField
          id="component-key"
          label="Highlight key (tên mesh trong model)"
          error={errors.highlightKey?.message}
        >
          <Input
            {...register('highlightKey')}
            placeholder="Part_banh_xe"
            className="font-mono"
            autoComplete="off"
          />
        </FormField>
        <FormField id="component-order" label="Thứ tự hiển thị" error={errors.displayOrder?.message}>
          <Input type="number" min={0} step={1} {...register('displayOrder', { valueAsNumber: true })} />
        </FormField>
      </div>
      {keyChanged ? (
        // SRS 3.4.2: key không có trong model vẫn được lưu nhưng phải cảnh báo — Portal không đọc được model 3D
        <p className="flex gap-2 rounded-md border border-brand/40 bg-brand/8 px-3 py-2 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          <span>
            Portal không kiểm tra được <span className="font-mono">{highlightKey}</span> có trong model 3D hay
            không. Nếu sai tên mesh, client sẽ không tô sáng bộ phận này — đối chiếu với tên mesh trong model
            trước khi lưu.
          </span>
        </p>
      ) : null}

      {formError ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
          Huỷ
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          {component ? 'Lưu bộ phận' : 'Thêm bộ phận'}
        </Button>
      </DialogFooter>
    </form>
  );
}
