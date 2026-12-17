import { ChevronLeft, MousePointerClick, Trash2, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { FormField } from '@/shared/components/FormField';
import { cn } from '@/shared/utils/cn';

import type { ActionDraftState } from '../hooks/useActionDraft';
import type { ActionType, StepMotion, Vector, VehicleModel } from '../types';
import type { StatePart } from '../utils/actionDraft';
import { clipDuration, isAdvanced, isBroken, topPieces } from '../utils/actionDraft';

import { MotionFields } from './MotionFields';
import { NumberInput } from './NumberInput';

interface MotionPanelProps {
  id: string;
  stepNumber: number;
  motion: StepMotion;
  type: ActionType | undefined;
  /** Đường dẫn lỗi của chuyển động, dạng "steps[0].motions[1]". */
  path: string;
  editor: ActionDraftState;
  model: VehicleModel;
  getBounds: (pieces: readonly string[]) => { min: Vector; max: Vector } | null;
  /** Bộ phận có clip trạng thái, cho ô Bộ phận của STATE. */
  states: readonly StatePart[];
  /** Về thuộc tính của bước. */
  onBack: () => void;
  onDelete: () => void;
}

/** Thuộc tính của chuyển động đang mở; trục, hướng của nó vẽ trên model. */
export function MotionPanel({
  id,
  stepNumber,
  motion: m,
  type,
  path,
  editor,
  model,
  getBounds,
  states,
  onBack,
  onDelete,
}: MotionPanelProps) {
  const errorOf = (key: string) => editor.errors[`${path}.${key}`];
  const broken = isBroken(m, model);
  const pieces = m.nodes ?? [];
  const fromClip = m.typeCode === 'CLIP' || m.typeCode === 'STATE';
  const untilEnd = m.typeCode === 'HIGHLIGHT' || m.typeCode === 'LABEL';
  const usesPieces = type?.requiresNodes ?? pieces.length > 0;
  const advanced = type?.params.filter(isAdvanced) ?? [];
  const fields = {
    id,
    motion: m,
    clips: model.clips,
    states,
    errorOf: (key: string) => errorOf(`params.${key}`),
    onChange: (key: string, value: unknown) => {
      const params: Record<string, unknown> = { ...m.params, [key]: value };
      // Đổi bộ phận thì đổi clip theo: thời lượng, chạy thử đọc clip; máy chủ cũng tự ghi lại khi lưu
      if (key === 'component') params.clip = states.find((s) => s.key === value)?.clip;
      if (value === undefined || value === null) delete params[key];
      editor.editMotion(
        { params, durationSec: clipDuration({ ...m, params }, model.clips) ?? m.durationSec },
        `params.${key}`,
      );
    },
    bounds: () => getBounds(pieces),
    picking: editor.pick === 'pivot',
    onPickPoint: () => editor.setPick('pivot'),
  };

  return (
    <div className="grid gap-4">
      <div className="flex items-start justify-between gap-2">
        <div className="grid min-w-0 gap-1">
          <button
            type="button"
            onClick={onBack}
            className="flex w-fit cursor-pointer items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="size-4" aria-hidden /> Bước {stepNumber}
          </button>
          <h2 className="text-base font-semibold break-words">{type?.name ?? m.typeCode}</h2>
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-8 shrink-0"
          aria-label="Xoá chuyển động"
          title="Xoá chuyển động"
          onClick={onDelete}
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
      {broken ? (
        <p className="text-sm font-medium text-destructive">
          Thiếu mảnh hoặc animation trong model đang dùng.
        </p>
      ) : null}
      {usesPieces || m.typeCode === 'SHAKE' ? (
        <PiecesField
          id={id}
          pieces={pieces}
          model={model}
          hint={m.typeCode === 'SHAKE' ? 'Không chọn mảnh nào thì rung cả model.' : undefined}
          error={errorOf('nodes')}
          picking={editor.pick === 'pieces'}
          onPicking={(on) => editor.setPick(on ? 'pieces' : null)}
          onChange={(nodes) => editor.editMotion({ nodes }, 'nodes')}
        />
      ) : null}
      {type ? <MotionFields {...fields} params={type.params.filter((p) => !isAdvanced(p))} /> : null}
      <div className="grid grid-cols-2 gap-3">
        <FormField
          id={`${id}-duration`}
          label="Kéo dài"
          error={errorOf('durationSec')}
          hint={
            fromClip
              ? m.typeCode === 'STATE'
                ? 'Theo thời lượng clip'
                : 'Theo animation và tốc độ'
              : untilEnd
                ? '0 là tới hết bước'
                : undefined
          }
        >
          <NumberInput
            unit="giây"
            disabled={fromClip}
            value={m.durationSec}
            onChange={(n) => editor.editMotion({ durationSec: n ?? 0 }, 'durationSec')}
          />
        </FormField>
        <FormField id={`${id}-delay`} label="Bắt đầu sau" error={errorOf('delaySec')}>
          <NumberInput
            unit="giây"
            value={m.delaySec}
            onChange={(n) => editor.editMotion({ delaySec: n ?? 0 }, 'delaySec')}
          />
        </FormField>
      </div>
      {m.typeCode === 'CLIP' && advanced.length === 0 ? null : (
        <details open={advanced.some((p) => errorOf(`params.${p.key}`)) || undefined}>
          <summary className="cursor-pointer text-sm text-muted-foreground">Nâng cao</summary>
          <div className="mt-3 grid gap-3">
            {advanced.length > 0 ? <MotionFields {...fields} params={advanced} /> : null}
            {m.typeCode === 'CLIP' ? null : (
              <FormField id={`${id}-role`} label="Màu tô lúc chạy">
                <NativeSelect
                  value={m.role ?? 'PRIMARY'}
                  onChange={(e) => editor.editMotion({ role: e.target.value as StepMotion['role'] }, 'role')}
                >
                  <option value="PRIMARY">Chính, thứ học viên cần nhìn</option>
                  <option value="SECONDARY">Phụ, chạy theo</option>
                </NativeSelect>
              </FormField>
            )}
          </div>
        </details>
      )}
    </div>
  );
}

interface PiecesFieldProps {
  id: string;
  pieces: string[];
  model: VehicleModel;
  hint?: string;
  error?: string;
  picking: boolean;
  onPicking: (on: boolean) => void;
  onChange: (pieces: string[]) => void;
}

/** Mảnh của một chuyển động: bấm trên model, hoặc gõ tên (mảnh nhóm không có hình, mảnh nằm khuất). */
function PiecesField({ id, pieces, model, hint, error, picking, onPicking, onChange }: PiecesFieldProps) {
  const [query, setQuery] = useState('');
  const known = new Set(model.nodes.map((n) => n.name));

  return (
    <div className="grid gap-2">
      <span className="text-sm font-medium">Mảnh</span>
      {pieces.length > 0 ? (
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {pieces.map((p) => (
            <li
              key={p}
              className={cn(
                'flex max-w-full items-center gap-1 rounded-full bg-card py-1 pr-1 pl-3 font-mono text-xs',
                !known.has(p) && 'text-destructive line-through',
              )}
              title={known.has(p) ? p : `${p}: không có trong bản model đang dùng`}
            >
              <span className="truncate">{p}</span>
              <button
                type="button"
                onClick={() => onChange(pieces.filter((x) => x !== p))}
                aria-label={`Bỏ mảnh ${p}`}
                className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-input"
              >
                <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant={picking ? 'default' : 'outline'}
          aria-pressed={picking}
          onClick={() => onPicking(!picking)}
        >
          <MousePointerClick aria-hidden /> {picking ? 'Xong' : 'Bấm trên model'}
        </Button>
        <Input
          list={`${id}-pieces`}
          value={query}
          placeholder="hoặc gõ tên"
          aria-label="Thêm mảnh theo tên"
          autoComplete="off"
          className="h-9 flex-1 font-mono text-xs"
          onChange={(e) => {
            const name = e.target.value;
            if (!known.has(name)) return setQuery(name);
            setQuery('');
            onChange(topPieces([...pieces, name], model.nodes));
          }}
        />
        <datalist id={`${id}-pieces`}>
          {model.nodes.map((n) => (
            <option key={n.name} value={n.name} />
          ))}
        </datalist>
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
    </div>
  );
}
