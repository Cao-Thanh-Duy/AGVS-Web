import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Camera,
  Eye,
  LoaderCircle,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useId, useState, type ReactNode, type RefObject } from 'react';
import { toast } from 'sonner';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { cn } from '@/shared/utils/cn';

import { authoringErrors, useSaveAction } from '../api/authoringApi';
import type { ActionDraftState } from '../hooks/useActionDraft';
import type { ActionStep, ActionType, StepMotion, Vector, VehicleComponent, VehicleModel } from '../types';
import {
  componentPieces,
  emptyStep,
  errorPlace,
  MAX_MOTIONS,
  MAX_STEPS,
  newMotion,
  swapped,
  toBody,
  toDraft,
} from '../utils/actionDraft';
import { stepDuration } from '../utils/actionTimeline';

import { ErrorList } from './FileDrop';
import { MotionCard } from './MotionCard';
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
  onPlay: (fromStep: number) => void;
  onClose: () => void;
}

/** Soạn một hoạt động: các bước chạy nối tiếp, chuyển động trong một bước chạy cùng lúc. Lưu trọn một lần. */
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
  onPlay,
  onClose,
}: ActionEditorProps) {
  const save = useSaveAction(vehicleId);
  const [messages, setMessages] = useState<string[]>([]);
  const { draft, open, errors } = editor;
  if (!draft) return null;
  const steps = draft.steps;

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
      setMessages(
        details.length > 0 ? details.map((d) => errorPlace(d.field) + d.message) : authoringErrors(error),
      );
      // Mở sẵn chỗ sai đầu tiên
      const place = /^steps\[(\d+)\](?:\.motions\[(\d+)\])?/.exec(
        details.find((d) => d.field.startsWith('steps['))?.field ?? '',
      );
      if (place) editor.focus({ step: Number(place[1]), motion: place[2] ? Number(place[2]) : null });
    }
  }

  function setSteps(next: ActionStep[], at: number) {
    setMessages([]);
    editor.edit({ steps: next });
    editor.focus({ step: Math.min(Math.max(at, 0), next.length - 1), motion: null });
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
        <button
          type="button"
          onClick={onClose}
          className="flex w-fit cursor-pointer items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> {component.name}
        </button>
        <FormField id="action-title" label="Tên hoạt động" error={errors.title}>
          <Input
            value={draft.title}
            maxLength={100}
            autoComplete="off"
            placeholder="Mở cửa"
            onChange={(e) => editor.edit({ title: e.target.value }, 'title')}
          />
        </FormField>
        <details>
          <summary className="cursor-pointer text-sm text-muted-foreground">Nguồn và ghi chú số liệu</summary>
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

        <ol className="m-0 grid list-none gap-3 p-0">
          {steps.map((s, i) => (
            <li
              key={i}
              className={cn(
                'min-w-0 rounded-2xl border',
                i === open.step ? 'border-foreground/30' : 'border-border',
                Object.keys(errors).some((k) => k.startsWith(`steps[${i}]`)) && 'border-destructive',
              )}
            >
              <div className="flex items-center gap-1 p-2">
                <button
                  type="button"
                  aria-expanded={i === open.step}
                  onClick={() => editor.focus({ step: i === open.step ? -1 : i, motion: null })}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl px-1 py-1 text-left text-sm"
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted font-mono text-xs">
                    {i + 1}
                  </span>
                  <span className={cn('min-w-0 flex-1 truncate', !s.caption && 'text-muted-foreground')}>
                    {s.caption || 'Chưa có chú thích'}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    {stepDuration(s).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} s
                  </span>
                </button>
                <IconButton label={`Chạy từ bước ${i + 1}`} onClick={() => onPlay(i)}>
                  <Play aria-hidden />
                </IconButton>
              </div>
              {i === open.step ? (
                <StepBody
                  step={s}
                  index={i}
                  count={steps.length}
                  editor={editor}
                  model={model}
                  types={types}
                  defaultPieces={componentPieces(component.id, components, model.nodes)}
                  getView={getView}
                  onLook={onLook}
                  getBounds={getBounds}
                  onMove={(by) => setSteps(swapped(steps, i, by), i + by)}
                  onDelete={() =>
                    setSteps(
                      steps.filter((_, j) => j !== i),
                      i - 1,
                    )
                  }
                />
              ) : null}
            </li>
          ))}
        </ol>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          disabled={steps.length >= MAX_STEPS}
          onClick={() => setSteps([...steps, emptyStep()], steps.length)}
        >
          <Plus aria-hidden /> Thêm bước
        </Button>
        <ErrorList messages={messages} />
      </div>
      <div className="flex gap-2 border-t border-border bg-card px-4 py-3">
        <Button type="submit" size="sm" disabled={!editor.dirty || save.isPending}>
          {save.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Lưu
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => onPlay(0)}>
          <Play aria-hidden /> Chạy thử
        </Button>
        <Button type="button" size="sm" variant="ghost" className="ml-auto" onClick={onClose}>
          Đóng
        </Button>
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

interface StepBodyProps extends Pick<
  ActionEditorProps,
  'editor' | 'model' | 'types' | 'getView' | 'onLook' | 'getBounds'
> {
  step: ActionStep;
  index: number;
  count: number;
  defaultPieces: string[];
  onMove: (by: 1 | -1) => void;
  onDelete: () => void;
}

function StepBody({
  step,
  index,
  count,
  editor,
  model,
  types,
  defaultPieces,
  getView,
  onLook,
  getBounds,
  onMove,
  onDelete,
}: StepBodyProps) {
  const id = useId();
  const motions = step.motions ?? [];
  const { camera } = step;
  const errorOf = (key: string) => editor.errors[`steps[${index}].${key}`];
  const set = (patch: Partial<ActionStep>, field: string) => editor.editStep(index, patch, field);

  function setMotions(next: StepMotion[], opened: number | null) {
    editor.editStep(index, { motions: next });
    editor.focus({ step: index, motion: opened });
  }

  return (
    <div className="grid gap-4 border-t border-border p-3">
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
          <ul className="m-0 grid list-none gap-2 p-0">
            {motions.map((m, j) => (
              <MotionCard
                key={j}
                id={`${id}-m${j}`}
                motion={m}
                type={types.find((t) => t.code === m.typeCode)}
                path={`steps[${index}].motions[${j}]`}
                editor={editor}
                model={model}
                opened={editor.open.motion === j}
                getBounds={getBounds}
                onToggle={() => editor.focus({ step: index, motion: editor.open.motion === j ? null : j })}
                onDelete={() =>
                  setMotions(
                    motions.filter((_, k) => k !== j),
                    null,
                  )
                }
              />
            ))}
          </ul>
        )}
        {motions.length < MAX_MOTIONS ? (
          <NativeSelect
            aria-label="Thêm chuyển động"
            value=""
            onChange={(e) => {
              const type = types.find((t) => t.code === e.target.value);
              if (type) setMotions([...motions, newMotion(type, defaultPieces)], motions.length);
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

      <details>
        <summary className="cursor-pointer text-sm text-muted-foreground">
          Lưu ý, nguồn, thời gian dừng
        </summary>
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

      <div className="flex justify-end gap-1">
        <IconButton label="Đưa bước lên" disabled={index === 0} onClick={() => onMove(-1)}>
          <ArrowUp aria-hidden />
        </IconButton>
        <IconButton label="Đưa bước xuống" disabled={index === count - 1} onClick={() => onMove(1)}>
          <ArrowDown aria-hidden />
        </IconButton>
        <IconButton label="Xoá bước" disabled={count === 1} onClick={onDelete}>
          <Trash2 aria-hidden />
        </IconButton>
      </div>
    </div>
  );
}
