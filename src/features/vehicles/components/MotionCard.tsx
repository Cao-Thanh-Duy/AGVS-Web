import { ChevronDown, MousePointerClick, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { FormField } from '@/shared/components/FormField';
import { cn } from '@/shared/utils/cn';

import type { ActionDraftState } from '../hooks/useActionDraft';
import type { ActionType, StepMotion, Vector, VehicleModel } from '../types';
import { clipDuration, isAdvanced, isBroken, topPieces } from '../utils/actionDraft';

import { MotionFields } from './MotionFields';
import { NumberInput } from './NumberInput';

interface MotionCardProps {
  id: string;
  motion: StepMotion;
  type: ActionType | undefined;
  /** Đường dẫn lỗi của chuyển động, dạng "steps[0].motions[1]". */
  path: string;
  editor: ActionDraftState;
  model: VehicleModel;
  opened: boolean;
  getBounds: (pieces: readonly string[]) => { min: Vector; max: Vector } | null;
  onToggle: () => void;
  onDelete: () => void;
}

/** Một chuyển động trong bước: gập thì một dòng tóm tắt, mở thì đủ ô nhập và model vẽ trục, hướng của nó. */
export function MotionCard({
  id,
  motion: m,
  type,
  path,
  editor,
  model,
  opened,
  getBounds,
  onToggle,
  onDelete,
}: MotionCardProps) {
  const errorOf = (key: string) => editor.errors[`${path}.${key}`];
  const broken = isBroken(m, model);
  const bad = broken || Object.keys(editor.errors).some((k) => k.startsWith(path));
  const pieces = m.nodes ?? [];
  const fromClip = m.typeCode === 'CLIP';
  const untilEnd = m.typeCode === 'HIGHLIGHT' || m.typeCode === 'LABEL';
  const usesPieces = type?.requiresNodes ?? pieces.length > 0;
  const duration =
    untilEnd && m.durationSec === 0
      ? 'tới hết bước'
      : `${m.durationSec.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} giây`;

  const advanced = type?.params.filter(isAdvanced) ?? [];
  const fields = {
    id,
    motion: m,
    clips: model.clips,
    errorOf: (key: string) => errorOf(`params.${key}`),
    onChange: (key: string, value: unknown) => {
      const params = { ...m.params, [key]: value };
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
    <li className={cn('rounded-xl bg-muted/60', bad && 'ring-1 ring-destructive')}>
      <div className="flex items-center gap-1 pr-1">
        <button
          type="button"
          aria-expanded={opened}
          onClick={onToggle}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-sm"
        >
          <ChevronDown
            className={cn('size-4 shrink-0 transition-transform', !opened && '-rotate-90')}
            aria-hidden
          />
          <span className="font-medium">{type?.name ?? m.typeCode}</span>
          <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
            {broken ? (
              <span className="font-medium text-destructive">Thiếu trong model đang dùng</span>
            ) : (
              <>
                {usesPieces ? `${pieces.length} mảnh · ` : ''}
                {duration}
              </>
            )}
          </span>
        </button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-8 shrink-0"
          aria-label="Xoá chuyển động"
          title="Xoá chuyển động"
          onClick={onDelete}
        >
          <X aria-hidden />
        </Button>
      </div>
      {opened ? (
        <div className="grid gap-3 px-3 pb-3">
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
              hint={fromClip ? 'Theo animation và tốc độ' : untilEnd ? '0 là tới hết bước' : undefined}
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
          {fromClip && advanced.length === 0 ? null : (
            <details open={advanced.some((p) => errorOf(`params.${p.key}`)) || undefined}>
              <summary className="cursor-pointer text-sm text-muted-foreground">Nâng cao</summary>
              <div className="mt-3 grid gap-3">
                {advanced.length > 0 ? <MotionFields {...fields} params={advanced} /> : null}
                {fromClip ? null : (
                  <FormField id={`${id}-role`} label="Màu tô lúc chạy">
                    <NativeSelect
                      value={m.role ?? 'PRIMARY'}
                      onChange={(e) =>
                        editor.editMotion({ role: e.target.value as StepMotion['role'] }, 'role')
                      }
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
      ) : null}
    </li>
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
