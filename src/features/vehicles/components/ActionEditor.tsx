import { Camera, ChevronRight, Eye, X } from 'lucide-react';
import { useId, useState, type ReactNode, type RefObject } from 'react';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';

import { authoringErrors, useSaveAction } from '../api/authoringApi';
import type { ActionDraftState } from '../hooks/useActionDraft';
import type { ActionStep, ActionType, StepMotion, Vector, VehicleComponent, VehicleModel } from '../types';
import {
  componentPieces,
  errorPlace,
  isBroken,
  MAX_MOTIONS,
  newMotion,
  toBody,
  toDraft,
  stateParts,
} from '../utils/actionDraft';
import { actionTool } from '../utils/actionTools';

import { ErrorList } from './FileDrop';
import { MotionPanel } from './MotionPanel';
import { NumberInput } from './NumberInput';

type StepView = NonNullable<ActionStep['camera']>;

interface ActionEditorProps {
  formRef: RefObject<HTMLFormElement | null>;
  vehicleId: string;
  component: VehicleComponent;
  components: VehicleComponent[];
  model: VehicleModel;
  types: ActionType[];
  editor: ActionDraftState;
  getView: () => StepView | null;
  onLook: (view: StepView) => void;
  getBounds: (pieces: readonly string[]) => { min: Vector; max: Vector } | null;
}

/** Thuộc tính của hoạt động, bước hoặc chuyển động đang mở; xếp bước và chỉnh thời gian ở dòng thời gian. Lưu trọn một lần. */
export function ActionEditor({
  formRef,
  vehicleId,
  component,
  components,
  model,
  types,
  editor,
  getView,
  onLook,
  getBounds,
}: ActionEditorProps) {
  const save = useSaveAction(vehicleId);
  const [messages, setMessages] = useState<string[]>([]);
  const { draft, open, errors } = editor;
  if (!draft) return null;
  const at = Math.min(Math.max(open.step, 0), draft.steps.length - 1);
  const step = draft.steps[at];
  const motion = open.motion === null ? undefined : step?.motions?.[open.motion];
  if (!step) return null;

  async function submit() {
    if (!draft) return;
    setMessages([]);
    try {
      const saved = await save.mutateAsync({
        componentId: component.id,
        actionId: draft.id,
        body: toBody(draft),
      });
      editor.load(toDraft(saved), true);
      toast.success('Đã lưu hoạt động.');
    } catch (error) {
      const details = toApiError(error)?.details ?? [];
      editor.setErrors(Object.fromEntries(details.map((d) => [d.field, d.message])));
      const all =
        details.length > 0 ? details.map((d) => errorPlace(d.field) + d.message) : authoringErrors(error);
      setMessages(all);
      toast.error(`Chưa lưu được. ${all[0] ?? ''}`);
      // Mở sẵn chỗ sai đầu tiên
      const place = /^steps\[(\d+)\](?:\.motions\[(\d+)\])?/.exec(
        details.find((d) => d.field.startsWith('steps['))?.field ?? '',
      );
      if (place) editor.focus({ step: Number(place[1]), motion: place[2] ? Number(place[2]) : null });
    }
  }

  function setMotions(next: StepMotion[], opened: number | null) {
    setMessages([]);
    editor.editStep(at, { motions: next });
    editor.focus({ step: at, motion: opened });
  }

  return (
    <form
      ref={formRef}
      className="flex min-h-0 flex-1 flex-col"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4">
        {motion && open.motion !== null ? (
          <MotionPanel
            id={`motion-${at}-${open.motion}`}
            stepNumber={at + 1}
            motion={motion}
            type={types.find((t) => t.code === motion.typeCode)}
            path={`steps[${at}].motions[${open.motion}]`}
            editor={editor}
            model={model}
            getBounds={getBounds}
            states={stateParts(components, model)}
            onBack={() => editor.focus({ step: at, motion: null })}
            onDelete={() =>
              setMotions(
                (step.motions ?? []).filter((_, i) => i !== open.motion),
                null,
              )
            }
          />
        ) : (
          <>
            <FormField id="action-title" label={`Tên hoạt động của ${component.name}`} error={errors.title}>
              <Input
                value={draft.title}
                maxLength={100}
                autoComplete="off"
                placeholder="Mở cửa"
                onChange={(e) => editor.edit({ title: e.target.value }, 'title')}
              />
            </FormField>
            <details open={Boolean(errors.source ?? errors.dataNote) || undefined}>
              <summary className="cursor-pointer text-sm text-muted-foreground">Nâng cao</summary>
              <div className="mt-3 grid gap-3">
                <FormField id="action-source" label="Nguồn giáo trình" error={errors.source}>
                  <Input
                    value={draft.source}
                    maxLength={200}
                    autoComplete="off"
                    onChange={(e) => editor.edit({ source: e.target.value }, 'source')}
                  />
                </FormField>
                <FormField id="action-data" label="Ghi chú số liệu" error={errors.dataNote}>
                  <Input
                    value={draft.dataNote}
                    maxLength={500}
                    autoComplete="off"
                    placeholder="Góc mở là giá trị minh hoạ"
                    onChange={(e) => editor.edit({ dataNote: e.target.value }, 'dataNote')}
                  />
                </FormField>
              </div>
            </details>
            <div className="border-t border-border" />
            <StepPanel
              key={at}
              step={step}
              index={at}
              editor={editor}
              model={model}
              types={types}
              defaultPieces={componentPieces(component.id, components, model.nodes)}
              getView={getView}
              onLook={onLook}
              onMotions={setMotions}
            />
          </>
        )}
        <ErrorList messages={messages} />
      </div>
    </form>
  );
}

function IconButton({
  label,
  children,
  disabled,
  onClick,
}: {
  label: string;
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      className="size-8 shrink-0"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

interface StepPanelProps extends Pick<
  ActionEditorProps,
  'editor' | 'model' | 'types' | 'getView' | 'onLook'
> {
  step: ActionStep;
  index: number;
  defaultPieces: string[];
  onMotions: (next: StepMotion[], opened: number | null) => void;
}

function StepPanel({
  step,
  index,
  editor,
  model,
  types,
  defaultPieces,
  getView,
  onLook,
  onMotions,
}: StepPanelProps) {
  const id = useId();
  const motions = step.motions ?? [];
  const { camera } = step;
  const errorOf = (key: string) => editor.errors[`steps[${index}].${key}`];
  const set = (patch: Partial<ActionStep>, field: string) => editor.editStep(index, patch, field);

  return (
    <div className="grid gap-4">
      <h2 className="text-base font-semibold">Bước {index + 1}</h2>
      <FormField id={`${id}-caption`} label="Chú thích học viên đọc" error={errorOf('caption')}>
        <Textarea
          rows={2}
          maxLength={500}
          value={step.caption}
          onChange={(e) => set({ caption: e.target.value }, 'caption')}
        />
      </FormField>

      <div className="grid gap-2">
        <span className="text-sm font-medium">Góc nhìn</span>
        <div className="flex flex-wrap items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              const view = getView();
              if (view) set({ camera: view }, 'camera');
            }}
          >
            <Camera aria-hidden /> Lấy góc đang xem
          </Button>
          {camera ? (
            <>
              <IconButton label="Xem lại góc này" onClick={() => onLook(camera)}>
                <Eye aria-hidden />
              </IconButton>
              <IconButton label="Bỏ góc nhìn" onClick={() => set({ camera: null }, 'camera')}>
                <X aria-hidden />
              </IconButton>
            </>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          {camera ? 'Camera bay tới góc này khi bắt đầu bước.' : 'Chưa đặt thì camera đứng yên ở bước này.'}
        </p>
        {errorOf('camera') ? <p className="text-xs text-destructive">{errorOf('camera')}</p> : null}
      </div>

      <div className="grid gap-2">
        <span className="text-sm font-medium">Chuyển động</span>
        {motions.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Chưa có. Bước chỉ có chú thích và góc nhìn cũng chạy được.
          </p>
        ) : (
          <ul className="m-0 grid list-none gap-1 p-0">
            {motions.map((m, j) => {
              const name = types.find((t) => t.code === m.typeCode)?.name ?? m.typeCode;
              const { icon: Icon } = actionTool(m.typeCode, name);
              return (
                <li key={j}>
                  <button
                    type="button"
                    onClick={() => editor.focus({ step: index, motion: j })}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl bg-muted/60 px-3 py-2 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{name}</span>
                    {isBroken(m, model) ? (
                      <span className="text-xs font-medium text-destructive">Thiếu trong model</span>
                    ) : null}
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {motions.length < MAX_MOTIONS ? (
          <NativeSelect
            aria-label="Thêm chuyển động"
            value=""
            onChange={(e) => {
              const type = types.find((t) => t.code === e.target.value);
              if (type) onMotions([...motions, newMotion(type, defaultPieces)], motions.length);
            }}
          >
            <option value="">Thêm chuyển động…</option>
            {types.map((t) => (
              <option key={t.code} value={t.code}>
                {t.name}
              </option>
            ))}
          </NativeSelect>
        ) : null}
      </div>

      <details open={['note', 'source', 'holdSec', 'minDurationSec'].some((k) => errorOf(k)) || undefined}>
        <summary className="cursor-pointer text-sm text-muted-foreground">Nâng cao</summary>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <FormField
            id={`${id}-note`}
            label="Lưu ý hiện dưới chú thích"
            className="col-span-2"
            error={errorOf('note')}
          >
            <Textarea
              rows={2}
              maxLength={500}
              value={step.note ?? ''}
              onChange={(e) => set({ note: e.target.value || null }, 'note')}
            />
          </FormField>
          <FormField
            id={`${id}-source`}
            label="Nguồn giáo trình"
            className="col-span-2"
            error={errorOf('source')}
          >
            <Input
              maxLength={200}
              autoComplete="off"
              value={step.source ?? ''}
              onChange={(e) => set({ source: e.target.value || null }, 'source')}
            />
          </FormField>
          <FormField id={`${id}-hold`} label="Dừng sau khi xong" error={errorOf('holdSec')}>
            <NumberInput
              unit="giây"
              value={step.holdSec}
              onChange={(n) => set({ holdSec: n ?? 0 }, 'holdSec')}
            />
          </FormField>
          <FormField id={`${id}-min`} label="Bước dài ít nhất" error={errorOf('minDurationSec')}>
            <NumberInput
              unit="giây"
              value={step.minDurationSec}
              onChange={(n) => set({ minDurationSec: n ?? 0 }, 'minDurationSec')}
            />
          </FormField>
        </div>
      </details>
    </div>
  );
}
