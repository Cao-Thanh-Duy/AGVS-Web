import { zodResolver } from '@hookform/resolvers/zod';
import { Ban, LoaderCircle, MousePointerClick, RotateCcw, Trash2, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { FormField } from '@/shared/components/FormField';
import { fieldErrors } from '@/shared/utils/apiErrors';

import { authoringErrors, componentBody, useDeleteComponent, useUpdateComponent } from '../api/authoringApi';
import { useSetComponentStatus } from '../api/vehiclesApi';
import { ZONE_LABELS, type ComponentZone, type VehicleComponent, type VehicleDetail } from '../types';

import { ErrorList } from './FileDrop';

const text = (n: number) => z.string().max(n, `Tối đa ${n} ký tự.`);
const required = (label: string, n: number) =>
  text(n).refine((s) => s.trim() !== '', `Ô ${label} là bắt buộc.`);

// giới hạn khớp Backend (VehicleComponentInputValidator)
const schema = z.object({
  name: required('Tên bộ phận', 100),
  zone: z.enum(['EXTERIOR', 'CABIN', 'EXTERNAL_EQUIPMENT']),
  location: required('Vị trí', 500),
  function: required('Chức năng', 1000),
  operation: text(5000),
  inspection: text(5000),
  safetyNote: text(1000),
});
type FormValues = z.infer<typeof schema>;

const toForm = (c: VehicleComponent): FormValues => ({
  name: c.name,
  zone: c.zone,
  location: c.location,
  function: c.function,
  operation: c.operation ?? '',
  inspection: c.inspection ?? '',
  safetyNote: c.safetyNote ?? '',
});
const emptyToNull = (s: string) => s.trim() || null;

export type PanelTab = 'info' | 'actions';

interface ComponentPanelProps {
  vehicle: VehicleDetail;
  component: VehicleComponent;
  /** Đang bấm mảnh trên model để gán cho bộ phận này. */
  picking: boolean;
  onPickingChange: (picking: boolean) => void;
  onRemovePiece: (piece: string) => void;
  onDirtyChange: (dirty: boolean) => void;
  /** Bỏ chọn bộ phận, về danh sách mảnh chưa gán. */
  onClose: () => void;
  onDeleted: () => void;
  tab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  actionCount: number;
  /** Nội dung tab Hoạt động. */
  actions: ReactNode;
}

/** Cột phải của màn soạn: mảnh 3D (lưu ngay khi bấm) và phần chữ học viên đọc (bấm Lưu). */
export function ComponentPanel({
  vehicle,
  component: c,
  picking,
  onPickingChange,
  onRemovePiece,
  onDirtyChange,
  onClose,
  onDeleted,
  tab,
  onTabChange,
  actionCount,
  actions,
}: ComponentPanelProps) {
  const update = useUpdateComponent(vehicle.id);
  const setStatus = useSetComponentStatus(vehicle.id);
  const remove = useDeleteComponent(vehicle.id);
  const [messages, setMessages] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<'delete' | 'retire' | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toForm(c) });
  const pieces = c.nodes ?? [];
  const children = vehicle.components.filter((x) => x.parentId === c.id).length;
  const retired = c.status === 'RETIRED';

  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  const onSubmit = handleSubmit(async (v) => {
    setMessages([]);
    try {
      const saved = await update.mutateAsync({
        componentId: c.id,
        body: {
          ...componentBody(c),
          name: v.name.trim(),
          zone: v.zone,
          location: v.location.trim(),
          function: v.function.trim(),
          operation: emptyToNull(v.operation),
          inspection: emptyToNull(v.inspection),
          safetyNote: emptyToNull(v.safetyNote),
        },
      });
      reset(toForm(saved));
      toast.success('Đã lưu bộ phận.');
    } catch (error) {
      for (const [field, message] of Object.entries(fieldErrors(error)))
        setError(field as FieldPath<FormValues>, { message });
      setMessages(authoringErrors(error));
    }
  });

  async function changeStatus(status: 'ACTIVE' | 'RETIRED') {
    try {
      await setStatus.mutateAsync({ componentId: c.id, status });
      toast.success(status === 'ACTIVE' ? 'Đã dùng lại bộ phận.' : 'Đã ngừng dùng bộ phận.');
    } catch (error) {
      toast.error(authoringErrors(error).join(' '));
      throw error;
    }
  }

  return (
    <div className="grid content-start gap-5 p-4">
      <div className="flex items-start justify-between gap-2">
        <h2 className="min-w-0 text-base font-semibold break-words">
          {c.name} {retired ? <Badge variant="secondary">Ngừng dùng</Badge> : null}
        </h2>
        <div className="flex shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            title={retired ? 'Dùng lại' : 'Ngừng dùng'}
            aria-label={retired ? `Dùng lại ${c.name}` : `Ngừng dùng ${c.name}`}
            disabled={setStatus.isPending}
            onClick={() =>
              retired ? void changeStatus('ACTIVE').catch(() => undefined) : setConfirm('retire')
            }
          >
            {retired ? <RotateCcw aria-hidden /> : <Ban aria-hidden />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            title={children > 0 ? 'Chuyển hoặc xoá bộ phận con trước' : 'Xoá'}
            aria-label={`Xoá ${c.name}`}
            disabled={children > 0}
            onClick={() => setConfirm('delete')}
          >
            <Trash2 aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            title="Đóng, xem mảnh chưa gán"
            aria-label="Đóng, xem mảnh chưa gán"
            onClick={onClose}
          >
            <X aria-hidden />
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => onTabChange(v as PanelTab)} className="min-w-0">
        <TabsList className="h-10">
          <TabsTrigger value="info">Thông tin</TabsTrigger>
          <TabsTrigger value="actions">
            Hoạt động <span className="font-mono">{actionCount}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="actions">{actions}</TabsContent>
        {/* Luôn giữ form: sang tab Hoạt động rồi quay lại thì chữ chưa lưu vẫn còn */}
        <TabsContent value="info" forceMount className="grid gap-5 data-[state=inactive]:hidden">
          <section aria-labelledby="pieces-title" className="grid gap-2">
            <h3 id="pieces-title" className="text-sm font-medium">
              Mảnh 3D
            </h3>
            {pieces.length > 0 ? (
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {pieces.map((p) => (
                  <li
                    key={p}
                    className="flex max-w-full items-center gap-1 rounded-full bg-muted py-1 pr-1 pl-3 font-mono text-xs"
                  >
                    <span className="truncate">{p}</span>
                    <button
                      type="button"
                      onClick={() => onRemovePiece(p)}
                      aria-label={`Bỏ mảnh ${p}`}
                      className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-input"
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">
                {children > 0
                  ? 'Chưa có mảnh riêng. Bộ phận này chỉ gom nhóm các bộ phận con.'
                  : 'Chưa gán mảnh nào nên học viên không thấy bộ phận này trên model.'}
              </p>
            )}
            <Button
              variant={picking ? 'default' : 'outline'}
              size="sm"
              className="w-fit"
              aria-pressed={picking}
              disabled={!vehicle.currentModelId}
              onClick={() => onPickingChange(!picking)}
            >
              <MousePointerClick aria-hidden /> {picking ? 'Xong' : 'Chọn mảnh trên model'}
            </Button>
            {picking ? (
              <p className="text-xs text-muted-foreground">
                Bấm mảnh để gán, bấm lại để bỏ. Mỗi lần bấm được lưu ngay.
              </p>
            ) : null}
          </section>

          <form onSubmit={(e) => void onSubmit(e)} noValidate className="grid gap-4">
            <FormField id="part-name" label="Tên bộ phận" error={errors.name?.message}>
              <Input {...register('name')} autoComplete="off" />
            </FormField>
            <FormField id="part-zone" label="Khu vực" error={errors.zone?.message}>
              <NativeSelect {...register('zone')}>
                {(Object.keys(ZONE_LABELS) as ComponentZone[]).map((z) => (
                  <option key={z} value={z}>
                    {ZONE_LABELS[z]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="part-location" label="Vị trí" error={errors.location?.message}>
              <Input {...register('location')} autoComplete="off" />
            </FormField>
            <FormField id="part-function" label="Chức năng" error={errors.function?.message}>
              <Textarea {...register('function')} rows={3} />
            </FormField>
            <FormField id="part-operation" label="Cách dùng" error={errors.operation?.message}>
              <Textarea {...register('operation')} rows={3} />
            </FormField>
            <FormField id="part-inspection" label="Kiểm tra trước ca" error={errors.inspection?.message}>
              <Textarea {...register('inspection')} rows={2} />
            </FormField>
            <FormField id="part-safety" label="Lưu ý an toàn" error={errors.safetyNote?.message}>
              <Textarea {...register('safetyNote')} rows={2} />
            </FormField>
            <ErrorList messages={messages} />
            <div className="sticky bottom-0 -mx-4 -mb-4 flex gap-2 border-t border-border bg-card px-4 py-3">
              <Button type="submit" size="sm" disabled={!isDirty || update.isPending}>
                {update.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
                Lưu
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!isDirty || update.isPending}
                onClick={() => {
                  reset(toForm(c));
                  setMessages([]);
                }}
              >
                Huỷ thay đổi
              </Button>
            </div>
          </form>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={confirm === 'retire'}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Ngừng dùng bộ phận"
        description={`Học viên sẽ không thấy “${c.name}”${children > 0 ? ` và ${children} bộ phận con` : ''} nữa. Bạn có thể dùng lại bất cứ lúc nào.`}
        confirmLabel="Ngừng dùng"
        destructive
        onConfirm={() => changeStatus('RETIRED')}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Xoá bộ phận"
        description={`Xoá “${c.name}” cùng các hoạt động của nó? Không khôi phục được. Các mảnh 3D trở lại chưa gán.`}
        confirmLabel="Xoá"
        destructive
        onConfirm={async () => {
          try {
            await remove.mutateAsync(c.id);
            toast.success('Đã xoá bộ phận.');
            onDeleted();
          } catch (error) {
            toast.error(authoringErrors(error).join(' '));
            throw error;
          }
        }}
      />
    </div>
  );
}
