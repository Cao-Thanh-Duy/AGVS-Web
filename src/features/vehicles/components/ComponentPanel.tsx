import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronRight, LoaderCircle, MousePointerClick, Trash2, X } from 'lucide-react';
import { useEffect, useImperativeHandle, useState, type Ref, type RefObject } from 'react';
import { useForm, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { FormField } from '@/shared/components/FormField';
import { InfoTip } from '@/shared/components/InfoTip';
import { fieldErrors } from '@/shared/utils/apiErrors';

import {
  authoringErrors,
  componentBody,
  useActions,
  useDeleteComponent,
  useSetActionStatus,
  useSetAnchor,
  useUpdateComponent,
} from '../api/authoringApi';
import { useSetComponentStatus } from '../api/vehiclesApi';
import { ZONE_LABELS, type ComponentZone, type VehicleComponent, type VehicleDetail } from '../types';
import { hiddenBy, isGroup } from '../utils/componentTree';

import { ErrorList } from './FileDrop';
import { BuiltInDemos, type BuiltInDemo } from './BuiltInDemos';

const text = (n: number) => z.string().max(n, `Tối đa ${n} ký tự.`);
const required = (label: string, n: number) =>
  text(n).refine((s) => s.trim() !== '', `Ô ${label} là bắt buộc.`);

// giới hạn khớp Backend (VehicleComponentInputValidator)
const draftSchema = z.object({
  name: required('Tên bộ phận', 100),
  zone: z.enum(['EXTERIOR', 'CABIN', 'EXTERNAL_EQUIPMENT']),
  location: text(500),
  function: text(1000),
  operation: text(5000),
  inspection: text(5000),
  safetyNote: text(1000),
});
/** Đang sử dụng và bộ phận đang hiện thì học viên đọc ngay nên không để trống được. */
const liveSchema = draftSchema.extend({
  location: required('Vị trí', 500),
  function: required('Chức năng', 1000),
});
type FormValues = z.infer<typeof draftSchema>;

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

/** Cho cây bộ phận bật / ẩn qua cột phải, để chữ chưa lưu được lưu kèm. */
export interface ComponentPanelHandle {
  setShown: (show: boolean) => Promise<void>;
}

interface ComponentPanelProps {
  formRef: RefObject<HTMLFormElement | null>;
  handle?: Ref<ComponentPanelHandle>;
  vehicle: VehicleDetail;
  component: VehicleComponent;
  /** Đang bấm mảnh trên model để gán cho bộ phận này. */
  picking: boolean;
  /** Bộ phận lấy từ model theo quy ước: mảnh đi theo file, không gán tay. */
  piecesFromModel: boolean;
  onPickingChange: (picking: boolean) => void;
  onRemovePiece: (piece: string) => void;
  onDirtyChange: (dirty: boolean) => void;
  /** Bỏ chọn bộ phận, không sửa bộ phận nào. */
  onClose: () => void;
  onDeleted: () => void;
  actionCount: number;
  onOpenActions: () => void;
  /**
   * Xe / thiết bị có sẵn (contract.64): mảnh, khu vực, hoạt động nằm sẵn trong bản mô phỏng nên không xoá, không gán mảnh, không soạn hoạt
   * động — chỉ chữ, hiện cho học viên và chấm.
   */
  builtIn?: boolean;
  /** Xe có sẵn: hoạt động của bộ phận đúng như màn Tìm hiểu (chỉ tên + các bước). */
  builtInDemos?: readonly BuiltInDemo[];
  /** Bấm một mảnh trong danh sách (xe có sẵn): đưa camera tới mảnh đó. */
  onFocusPiece?: (piece: string) => void;
}

/** Cột phải của màn soạn: mảnh 3D (lưu ngay khi bấm) và phần chữ học viên đọc (bấm Lưu). */
export function ComponentPanel({
  formRef,
  handle,
  vehicle,
  component: c,
  picking,
  piecesFromModel,
  onPickingChange,
  onRemovePiece,
  onDirtyChange,
  onClose,
  onDeleted,
  actionCount,
  onOpenActions,
  builtIn = false,
  builtInDemos,
  onFocusPiece,
}: ComponentPanelProps) {
  const update = useUpdateComponent(vehicle.id);
  const setStatus = useSetComponentStatus(vehicle.id);
  const setAnchor = useSetAnchor(vehicle.id);
  const remove = useDeleteComponent(vehicle.id);
  const [messages, setMessages] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<'delete' | null>(null);
  // Bộ phận ẩn với học viên thì không bắt điền chữ (contract.61); react-hook-form nhận resolver mới mỗi lần vẽ
  const hidden = hiddenBy(vehicle.components, c);
  const group = isGroup(vehicle.components, c);
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(vehicle.status === 'ACTIVE' && !hidden && !group ? liveSchema : draftSchema),
    defaultValues: toForm(c),
  });
  const pieces = c.nodes ?? [];
  const children = vehicle.components.filter((x) => x.parentId === c.id).length;
  const hiddenError = Boolean(errors.operation ?? errors.inspection ?? errors.safetyNote ?? errors.zone);
  const missing = (value: string) =>
    value || hidden || group ? undefined : 'Cần có trước khi đưa vào sử dụng.';

  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  /** Lưu phần chữ; `quiet` = không báo "Đã lưu" (lưu kèm khi bật Hiện cho học viên). */
  async function save(v: FormValues, quiet = false): Promise<boolean> {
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
      if (!quiet) toast.success('Đã lưu bộ phận.');
      return true;
    } catch (error) {
      for (const [field, message] of Object.entries(fieldErrors(error)))
        setError(field as FieldPath<FormValues>, { message });
      setMessages(authoringErrors(error));
      return false;
    }
  }

  const onSubmit = handleSubmit(async (v) => {
    await save(v);
  });

  /**
   * Bật hiện mà phần chữ chưa lưu: kiểm như lúc đang hiện (cần vị trí, chức năng) rồi lưu luôn, không bắt bấm Lưu trước — Backend chỉ
   * xét chữ đã lưu nên bật thẳng sẽ bị từ chối.
   */
  async function saveBeforeShow(): Promise<boolean> {
    const values = getValues();
    const checked = (group ? draftSchema : liveSchema).safeParse(values);
    if (!checked.success) {
      for (const issue of checked.error.issues)
        setError(issue.path[0] as FieldPath<FormValues>, { message: issue.message });
      toast.error(`Điền đủ vị trí, chức năng của ${c.name} rồi bật lại.`);
      return false;
    }
    if (!isDirty) return true;
    return save(checked.data, true);
  }

  async function changeShown(show: boolean) {
    if (show && !(await saveBeforeShow())) return;
    try {
      await setStatus.mutateAsync({ componentId: c.id, status: show ? 'ACTIVE' : 'RETIRED' });
      toast.success(
        show
          ? `Học viên thấy ${c.name}${hidden && hidden.id !== c.id ? ` và ${hidden.name}` : ''}.`
          : `Đã ẩn ${c.name}${children > 0 ? ' cùng các bộ phận con' : ''} với học viên.`,
      );
    } catch (error) {
      toast.error(authoringErrors(error).join(' '));
    }
  }

  useImperativeHandle(handle, () => ({ setShown: changeShown }));

  return (
    <div className="grid content-start gap-5 p-4">
      <div className="flex items-start justify-between gap-2">
        <h2 className="min-w-0 text-base font-semibold break-words">
          {c.name} {hidden ? <Badge variant="secondary">Đang ẩn</Badge> : null}
        </h2>
        <div className="flex shrink-0">
          {builtIn ? null : (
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
          )}
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            title="Bỏ chọn"
            aria-label="Bỏ chọn bộ phận"
            onClick={onClose}
          >
            <X aria-hidden />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-border px-3 py-2.5">
        <span id={`shown-${c.id}`} className="min-w-0 flex-1 text-sm font-medium">
          Hiện cho học viên
          {setStatus.isPending ? (
            <LoaderCircle className="ml-1.5 inline size-3.5 animate-spin" aria-hidden />
          ) : null}
          {hidden && hidden.id !== c.id ? (
            <span className="block text-xs font-normal text-muted-foreground">
              Đang ẩn theo {hidden.name}
            </span>
          ) : null}
        </span>
        <InfoTip label="Giải thích Hiện cho học viên">
          {group
            ? 'Bộ phận nhóm: học viên bấm vào các bộ phận con, nhóm không có chấm riêng và không cần vị trí, chức năng.'
            : !hidden
              ? 'Học viên thấy bộ phận này ở Tìm hiểu xe, cần đủ vị trí và chức năng.'
              : hidden.id === c.id
                ? 'Đang ẩn: học viên không thấy, không cần điền vị trí, chức năng.'
                : `Đang ẩn theo ${hidden.name}. Bật lên thì ${hidden.name} cũng hiện.`}
          {!hidden && !group && (builtIn || vehicle.currentModelId) ? (
            <>
              <br />
              {c.anchor
                ? 'Chấm trắng trên model là chỗ học viên bấm, bạn đã đặt tay. '
                : 'Chấm trắng trên model là chỗ học viên bấm, đang tự tính. '}
              Kéo chấm trên bộ phận để đổi chỗ.
            </>
          ) : null}
        </InfoTip>
        <Switch
          aria-labelledby={`shown-${c.id}`}
          checked={!hidden}
          disabled={setStatus.isPending || update.isPending}
          onCheckedChange={(on) => void changeShown(on)}
        />
      </div>
      {group ? (
        <p className="-mt-2 rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
          Bộ phận nhóm: không có mảnh riêng, học viên tương tác với {children} bộ phận con. Không có chấm
          riêng, vị trí và chức năng để trống được.
        </p>
      ) : null}
      {!hidden && !group && c.anchor ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="-mt-2 w-fit"
          disabled={setAnchor.isPending}
          onClick={() =>
            setAnchor.mutate(
              { componentId: c.id, anchor: null },
              {
                onSuccess: () => toast.success('Chấm về chỗ tự tính.'),
                onError: (error) => toast.error(authoringErrors(error).join(' ')),
              },
            )
          }
        >
          Về chỗ tự động
        </Button>
      ) : null}

      <div className="grid gap-5">
        <form ref={formRef} onSubmit={(e) => void onSubmit(e)} noValidate className="grid gap-4">
          <FormField id="part-name" label="Tên" error={errors.name?.message}>
            <Input {...register('name')} autoComplete="off" />
          </FormField>
          <FormField
            id="part-location"
            label="Vị trí"
            error={errors.location?.message}
            hint={missing(c.location)}
          >
            <Input {...register('location')} autoComplete="off" placeholder="Hông trái thùng hàng" />
          </FormField>
          <FormField
            id="part-function"
            label="Chức năng"
            error={errors.function?.message}
            hint={missing(c.function)}
          >
            <Textarea {...register('function')} rows={3} placeholder="Che hàng khi kéo, mở ra để bốc xếp" />
          </FormField>
          {builtIn ? (
            <details>
              <summary className="cursor-pointer text-sm text-muted-foreground">
                Mảnh 3D <span className="font-mono">{pieces.length}</span> · {ZONE_LABELS[c.zone]}
              </summary>
              <ul className="m-0 mt-2 flex list-none flex-wrap gap-1.5 p-0">
                {pieces.map((p) => (
                  <li key={p} className="max-w-full">
                    <button
                      type="button"
                      title="Nhìn mảnh này trên model"
                      onClick={() => onFocusPiece?.(p)}
                      className="max-w-full cursor-pointer truncate rounded-full bg-muted px-3 py-1 font-mono text-xs hover:bg-input"
                    >
                      {p}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                Mảnh, khu vực và hoạt động nằm sẵn trong bản mô phỏng.
              </p>
            </details>
          ) : (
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
                    ? 'Bộ phận nhóm: hình là các bộ phận con, không cần mảnh riêng.'
                    : 'Chưa gán mảnh nào nên học viên không thấy bộ phận này trên model.'}
                </p>
              )}
              {piecesFromModel ? (
                <p className="text-xs text-muted-foreground">
                  Mảnh lấy từ model. Muốn đổi thì sửa trong Blender rồi tải model lại.
                </p>
              ) : (
                <Button
                  type="button"
                  variant={picking ? 'default' : 'outline'}
                  size="sm"
                  className="w-fit"
                  aria-pressed={picking}
                  disabled={!vehicle.currentModelId}
                  onClick={() => onPickingChange(!picking)}
                >
                  <MousePointerClick aria-hidden /> {picking ? 'Xong' : 'Chọn mảnh trên model'}
                </Button>
              )}
              {picking && !piecesFromModel ? (
                <p className="text-xs text-muted-foreground">
                  Bấm mảnh để gán, bấm lại để bỏ. Mỗi lần bấm được lưu ngay.
                </p>
              ) : null}
            </section>
          )}
          <details open={hiddenError || undefined}>
            <summary className="cursor-pointer text-sm text-muted-foreground">
              {builtIn ? 'Cách dùng, kiểm tra, an toàn' : 'Cách dùng, kiểm tra, an toàn, khu vực'}
            </summary>
            <div className="mt-3 grid gap-4">
              <FormField id="part-operation" label="Cách dùng" error={errors.operation?.message}>
                <Textarea {...register('operation')} rows={3} />
              </FormField>
              <FormField id="part-inspection" label="Kiểm tra trước ca" error={errors.inspection?.message}>
                <Textarea {...register('inspection')} rows={2} />
              </FormField>
              <FormField id="part-safety" label="Lưu ý an toàn" error={errors.safetyNote?.message}>
                <Textarea {...register('safetyNote')} rows={2} />
              </FormField>
              {builtIn ? null : (
                <FormField id="part-zone" label="Khu vực" error={errors.zone?.message}>
                  <NativeSelect {...register('zone')}>
                    {(Object.keys(ZONE_LABELS) as ComponentZone[]).map((z) => (
                      <option key={z} value={z}>
                        {ZONE_LABELS[z]}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
              )}
            </div>
          </details>
          {hidden || builtIn ? null : <DemoSwitch vehicleId={vehicle.id} componentId={c.id} />}
          {builtIn ? (
            <BuiltInDemos demos={builtInDemos ?? []} />
          ) : (
            <button
              type="button"
              onClick={onOpenActions}
              className="-mx-1 flex w-fit cursor-pointer items-center gap-1 rounded-xl px-1 text-sm text-muted-foreground hover:text-foreground"
            >
              Hoạt động <span className="font-mono">{actionCount}</span>{' '}
              <ChevronRight className="size-4" aria-hidden />
            </button>
          )}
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
      </div>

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

/**
 * Bật / tắt "Xem hoạt động" của bộ phận cho học viên (Duy 17/12): tắt = mọi hoạt động của bộ phận ngừng dùng, máy chủ không gửi
 * cho bản mô phỏng nên Unity chỉ còn thông tin, không có nút Xem hoạt động. Bật lại = dùng lại mọi hoạt động của bộ phận.
 */
function DemoSwitch({ vehicleId, componentId }: { vehicleId: string; componentId: string }) {
  const actions = useActions(vehicleId);
  const setStatus = useSetActionStatus(vehicleId);
  const [busy, setBusy] = useState(false);
  const own = (actions.data ?? []).filter((a) => a.componentId === componentId);
  if (own.length === 0) return null;
  const on = own.some((a) => a.status === 'ACTIVE');

  async function toggle(next: boolean) {
    setBusy(true);
    try {
      const target = next ? 'ACTIVE' : 'RETIRED';
      for (const a of own.filter((x) => x.status !== target))
        await setStatus.mutateAsync({ actionId: a.id, status: target });
      toast.success(
        next
          ? 'Học viên xem được thao tác của bộ phận này.'
          : 'Đã tắt thao tác: học viên chỉ xem thông tin của bộ phận này.',
      );
    } catch (error) {
      toast.error(authoringErrors(error).join(' '));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border px-3 py-2.5">
      <span id={`demo-${componentId}`} className="min-w-0 flex-1 text-sm font-medium">
        Cho học viên xem thao tác
        {busy ? <LoaderCircle className="ml-1.5 inline size-3.5 animate-spin" aria-hidden /> : null}
      </span>
      <InfoTip label="Giải thích Cho học viên xem thao tác">
        {on
          ? 'Bản mô phỏng có nút Xem hoạt động cho bộ phận này.'
          : 'Đang tắt: học viên chỉ xem thông tin, không có Xem hoạt động.'}
      </InfoTip>
      <Switch
        aria-labelledby={`demo-${componentId}`}
        checked={on}
        disabled={busy}
        onCheckedChange={(next) => void toggle(next)}
      />
    </div>
  );
}
