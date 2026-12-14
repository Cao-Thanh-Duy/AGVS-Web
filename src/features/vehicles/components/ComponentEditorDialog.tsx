import { zodResolver } from '@hookform/resolvers/zod';
import { Info, LoaderCircle, Lock } from 'lucide-react';
import { useState } from 'react';
import { useForm, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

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
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';

import { useSaveComponent } from '../api/vehiclesApi';
import { ZONE_LABELS, type VehicleComponent } from '../types';

const required = (label: string) => z.string().trim().min(1, `Ô ${label} là bắt buộc.`); // MSG-06
// giới hạn khớp Backend (VehicleComponentInputValidator; Duy 09/12: Vị trí 100 → 500 ký tự)
const max = (n: number) => `Tối đa ${n} ký tự.`;

// Duy 28/11 (contract.31): chỉ phần chữ hiện cho học viên sửa được — bản mô phỏng phủ chữ này lên màn tìm hiểu xe theo
// highlight key. Mã, khu vực, highlight key, thứ tự gắn với mô hình 3D / danh mục của Unity nên chỉ xem (Backend cũng giữ nguyên).
const schema = z.object({
  name: required('Tên bộ phận').max(100, max(100)),
  location: required('Vị trí').max(500, max(500)),
  function: required('Chức năng').max(1000, max(1000)),
  operation: z.string().max(5000, max(5000)),
  inspection: z.string().max(5000, max(5000)),
  safetyNote: z.string().max(1000, max(1000)),
});
type FormValues = z.infer<typeof schema>;

interface ComponentEditorDialogProps {
  vehicleId: string;
  /** Bộ phận đang sửa (Portal không thêm bộ phận: danh mục lấy từ Unity). */
  component: VehicleComponent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** P-08 Component Editor (SRS 3.4.2). */
export function ComponentEditorDialog(props: ComponentEditorDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto">
        {/* key: mở lại dialog thì form lấy dữ liệu mới, không giữ giá trị lần trước */}
        {props.open && props.component ? (
          <ComponentForm key={props.component.id} {...props} component={props.component} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function toForm(c: VehicleComponent): FormValues {
  return {
    name: c.name,
    location: c.location,
    function: c.function,
    operation: c.operation ?? '',
    inspection: c.inspection ?? '',
    safetyNote: c.safetyNote ?? '',
  };
}

const emptyToNull = (s: string) => (s.trim() === '' ? null : s.trim());

/** Trường gắn với mô hình 3D của bản mô phỏng: chỉ xem. */
function LockedValue({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="grid content-start gap-1.5">
      <span className="flex items-center gap-1.5 text-sm font-medium">
        {label}
        <Lock className="size-3.5 text-muted-foreground" aria-label="Chỉ xem" />
      </span>
      <span
        className={`flex min-h-10 items-center rounded-xl bg-surface px-3 text-sm break-all text-muted-foreground ${mono ? 'font-mono' : ''}`}
      >
        {value || '—'}
      </span>
    </div>
  );
}

function ComponentForm({
  vehicleId,
  component,
  onOpenChange,
}: ComponentEditorDialogProps & { component: VehicleComponent }) {
  const save = useSaveComponent(vehicleId);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toForm(component) });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await save.mutateAsync({
        componentId: component.id,
        body: {
          // gửi lại nguyên các trường gắn với mô hình (Backend bỏ qua nếu khác)
          code: component.code ?? null,
          zone: component.zone,
          highlightKey: component.highlightKey,
          displayOrder: component.displayOrder,
          name: values.name.trim(),
          location: values.location.trim(),
          function: values.function.trim(),
          operation: emptyToNull(values.operation),
          inspection: emptyToNull(values.inspection),
          safetyNote: emptyToNull(values.safetyNote),
        },
      });
      toast.success('Đã lưu thành công.'); // MSG-09
      onOpenChange(false);
    } catch (error) {
      for (const [field, message] of Object.entries(fieldErrors(error))) {
        setError(field as FieldPath<FormValues>, { message });
      }
      setFormError(describeApiError(error));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{`Sửa bộ phận “${component.name}”`}</DialogTitle>
        <DialogDescription>
          Chữ ở đây hiện trong màn tìm hiểu xe của bản mô phỏng. Học viên thấy nội dung mới ở lần mở màn tìm
          hiểu tiếp theo — bản mô phỏng tải lại mỗi khi về Main Menu, không cần mở lại.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="component-name" label="Tên bộ phận" error={errors.name?.message}>
          <Input {...register('name')} autoComplete="off" />
        </FormField>
        <FormField id="component-location" label="Vị trí" error={errors.location?.message}>
          <Input {...register('location')} placeholder="Cabin bên trái, khung sau…" autoComplete="off" />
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

      <div className="grid gap-4 sm:grid-cols-4">
        <LockedValue label="Mã" value={component.code ?? ''} mono />
        <LockedValue label="Khu vực" value={ZONE_LABELS[component.zone]} />
        <LockedValue label="Highlight key" value={component.highlightKey ?? ''} mono />
        <LockedValue label="Thứ tự" value={String(component.displayOrder)} />
      </div>
      <p className="flex gap-2 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>
          Mã, khu vực, highlight key và thứ tự gắn với mô hình 3D trong bản mô phỏng (highlight key là tên bộ
          phận để bản mô phỏng ghép chữ và tô sáng), nên không sửa ở Portal — đổi các trường này cần phát hành
          bản mô phỏng mới.
        </span>
      </p>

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
          Lưu bộ phận
        </Button>
      </DialogFooter>
    </form>
  );
}
