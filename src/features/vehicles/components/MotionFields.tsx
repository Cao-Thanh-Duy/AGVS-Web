import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { FormField } from '@/shared/components/FormField';
import { RoundCheck } from '@/shared/components/RoundCheck';

import type { ActionParam, StepMotion, Vector, VehicleModel } from '../types';
import type { StatePart } from '../utils/actionDraft';

import { NumberInput } from './NumberInput';

/** Hướng theo hệ của file GLB: +X bên trái xe, +Y lên, +Z đầu xe. */
const DIRECTIONS: { label: string; axisLabel?: string; vector: Vector }[] = [
  { label: 'Lên', axisLabel: 'Đứng (trên xuống dưới)', vector: [0, 1, 0] },
  { label: 'Xuống', vector: [0, -1, 0] },
  { label: 'Sang trái xe', axisLabel: 'Ngang xe (trái sang phải)', vector: [1, 0, 0] },
  { label: 'Sang phải xe', vector: [-1, 0, 0] },
  { label: 'Về đầu xe', axisLabel: 'Dọc xe (đầu tới đuôi)', vector: [0, 0, 1] },
  { label: 'Về đuôi xe', vector: [0, 0, -1] },
];

const PIVOTS: { label: string; axis: 0 | 1 | 2; side: 'min' | 'max' }[] = [
  { label: 'Mép trước', axis: 2, side: 'max' },
  { label: 'Mép sau', axis: 2, side: 'min' },
  { label: 'Mép trái', axis: 0, side: 'max' },
  { label: 'Mép phải', axis: 0, side: 'min' },
  { label: 'Mép trên', axis: 1, side: 'max' },
  { label: 'Mép dưới', axis: 1, side: 'min' },
];

const isVector = (v: unknown): v is Vector => Array.isArray(v) && v.length === 3;

interface MotionFieldsProps {
  id: string;
  motion: StepMotion;
  params: readonly ActionParam[];
  clips: VehicleModel['clips'];
  states: readonly StatePart[];
  errorOf: (key: string) => string | undefined;
  onChange: (key: string, value: unknown) => void;
  /** Hộp bao các mảnh của chuyển động này trên model; null khi chưa dựng xong. */
  bounds: () => { min: Vector; max: Vector } | null;
  picking: boolean;
  onPickPoint: () => void;
}

/** Ô nhập của một chuyển động, sinh từ định nghĩa tham số máy chủ trả: thêm kiểu mới bằng dữ liệu thì form tự có. */
export function MotionFields({ params, ...props }: MotionFieldsProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {params.map((p) => (
        <ParamField key={p.key} param={p} {...props} />
      ))}
    </div>
  );
}

function ParamField({
  id,
  param: p,
  motion,
  clips,
  states,
  errorOf,
  onChange,
  bounds,
  picking,
  onPickPoint,
}: Omit<MotionFieldsProps, 'params'> & { param: ActionParam }) {
  const value = motion.params?.[p.key];
  const set = (next: unknown) => onChange(p.key, next);
  const field = { id: `${id}-${p.key}`, label: p.label, error: errorOf(p.key) };
  const choice = typeof value === 'string' ? value : '';

  switch (p.type) {
    case 'BOOLEAN':
      return (
        <label className="col-span-2 flex cursor-pointer items-center gap-2 text-sm">
          <RoundCheck checked={value === true} onChange={(e) => set(e.target.checked)} /> {p.label}
        </label>
      );
    case 'NUMBER':
      // Phần trăm có hai đầu (Trạng thái): kéo thanh, model đứng ngay ở mức đó
      if (p.unit === '%' && p.min != null && p.max != null)
        return (
          <div className="col-span-2 flex items-end gap-3">
            {/* FormField gắn nhãn, lỗi vào đúng một ô: thanh trượt; ô số bên cạnh có tên riêng (như ô màu) */}
            <FormField {...field} className="min-w-0 flex-1">
              <input
                type="range"
                min={p.min}
                max={p.max}
                step={5}
                value={typeof value === 'number' ? value : p.max}
                aria-valuetext={`${typeof value === 'number' ? value : p.max} %`}
                onChange={(e) => set(Number(e.target.value))}
                className="h-10 w-full cursor-pointer accent-primary"
              />
            </FormField>
            <div className="w-28 shrink-0">
              <NumberInput
                aria-label={`${p.label} (${p.unit})`}
                value={typeof value === 'number' ? value : null}
                unit={p.unit}
                onChange={set}
              />
            </div>
          </div>
        );
      return (
        <FormField {...field}>
          <NumberInput value={typeof value === 'number' ? value : null} unit={p.unit} onChange={set} />
        </FormField>
      );
    case 'COMPONENT':
      return (
        <FormField
          {...field}
          className="col-span-2"
          hint={
            states.length === 0
              ? 'Chưa có bộ phận nào có clip trạng thái. Bấm “Lấy cấu trúc từ model” ở hộp Model.'
              : 'Hoặc bấm bộ phận trên model khi đang cầm công cụ Trạng thái.'
          }
        >
          <NativeSelect value={choice} onChange={(e) => set(e.target.value || undefined)}>
            <option value="">Chưa chọn</option>
            {choice && !states.some((s) => s.key === choice) ? (
              <option value={choice}>{choice} (không có trong model)</option>
            ) : null}
            {states.map((s) => (
              <option key={s.key} value={s.key}>
                {s.name} · {s.durationSec.toLocaleString('vi-VN')} s
              </option>
            ))}
          </NativeSelect>
        </FormField>
      );
    case 'CHOICE':
    case 'CLIP': {
      const options =
        p.type === 'CLIP'
          ? clips.map((c) => ({
              value: c.name,
              label: `${c.name} · ${c.durationSec.toLocaleString('vi-VN')} s`,
            }))
          : (p.options ?? []);
      return (
        <FormField
          {...field}
          className="col-span-2"
          hint={
            p.type === 'CLIP' && clips.length === 0
              ? 'Model này không có animation. Làm trong phần mềm 3D rồi tải bản model mới.'
              : undefined
          }
        >
          <NativeSelect value={choice} onChange={(e) => set(e.target.value || undefined)}>
            <option value="">Chưa chọn</option>
            {/* animation đã mất ở bản model mới vẫn phải hiện tên để biết mà thay */}
            {choice && !options.some((o) => o.value === choice) ? (
              <option value={choice}>{choice} (không có trong model)</option>
            ) : null}
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      );
    }
    case 'COLOR':
      return (
        <div className="col-span-2 flex items-end gap-2">
          <FormField {...field} className="flex-1">
            <Input
              type="color"
              className="cursor-pointer p-1"
              value={choice || '#ffffff'}
              onChange={(e) => set(e.target.value)}
            />
          </FormField>
          {choice ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Dùng màu của mảnh"
              title="Dùng màu của mảnh"
              onClick={() => set(undefined)}
            >
              <X aria-hidden />
            </Button>
          ) : null}
        </div>
      );
    case 'TEXT':
      return (
        <FormField {...field} className="col-span-2">
          <Input
            value={choice}
            maxLength={p.max ?? 200}
            autoComplete="off"
            onChange={(e) => set(e.target.value)}
          />
        </FormField>
      );
    case 'VECTOR3':
      if (p.key === 'axis')
        return <AxisField {...field} slide={motion.typeCode === 'TRANSLATE'} value={value} onChange={set} />;
      if (p.key === 'pivot')
        return (
          <PivotField
            {...field}
            value={value}
            onChange={set}
            bounds={bounds}
            picking={picking}
            onPickPoint={onPickPoint}
          />
        );
      return (
        <div className="col-span-2 grid gap-2">
          <span className="text-sm font-medium">{p.label}</span>
          <VectorInputs id={field.id} label={p.label} value={value} onChange={set} />
          {field.error ? <p className="text-xs font-medium text-destructive">{field.error}</p> : null}
        </div>
      );
  }
}

interface VectorFieldProps {
  id: string;
  label: string;
  error?: string;
  value: unknown;
  onChange: (value: Vector | undefined) => void;
}

function AxisField({ id, label, error, value, slide, onChange }: VectorFieldProps & { slide: boolean }) {
  // Xoay thì chiều nằm ở dấu của góc, chỉ cần ba trục; trượt thì cần đủ sáu hướng
  const options = DIRECTIONS.filter((d) => slide || d.axisLabel);
  const vector = isVector(value) ? value : null;
  const known = vector ? options.findIndex((d) => d.vector.every((x, i) => x === vector[i])) : -1;
  return (
    <div className="col-span-2 grid gap-2">
      <FormField id={id} label={label} error={error}>
        <NativeSelect
          value={!vector ? '' : known < 0 ? 'custom' : String(known)}
          onChange={(e) => {
            if (e.target.value === 'custom') onChange(vector ? [...vector.slice(0, 2), 0.5] : [0, 1, 1]);
            else onChange(options[Number(e.target.value)]?.vector);
          }}
        >
          {vector ? null : <option value="">Chưa chọn</option>}
          {options.map((d, i) => (
            <option key={d.label} value={i}>
              {slide ? d.label : d.axisLabel}
            </option>
          ))}
          <option value="custom">Hướng chéo, tự nhập</option>
        </NativeSelect>
      </FormField>
      {vector && known < 0 ? <VectorInputs id={id} label={label} value={vector} onChange={onChange} /> : null}
    </div>
  );
}

function PivotField({
  id,
  label,
  error,
  value,
  onChange,
  bounds,
  picking,
  onPickPoint,
}: VectorFieldProps & Pick<MotionFieldsProps, 'bounds' | 'picking' | 'onPickPoint'>) {
  const vector = isVector(value) ? value : null;
  return (
    <div className="col-span-2 grid gap-2">
      <FormField id={id} label={label} error={error}>
        <NativeSelect
          value={picking ? 'pick' : vector ? 'custom' : 'center'}
          onChange={(e) => {
            const to = e.target.value;
            if (to === 'center') return onChange(undefined);
            if (to === 'pick') return onPickPoint();
            const box = bounds();
            const edge = PIVOTS[Number(to)];
            if (!box || !edge) return;
            const center = box.min.map((x, i) => Math.round((x + (box.max[i] ?? x)) * 500) / 1000);
            onChange(center.map((x, i) => (i === edge.axis ? (box[edge.side][i] ?? x) : x)));
          }}
        >
          <option value="center">Tâm của mảnh</option>
          {PIVOTS.map((e, i) => (
            <option key={e.label} value={i}>
              {e.label} của mảnh
            </option>
          ))}
          <option value="pick">Bấm một điểm trên model</option>
          {vector ? <option value="custom">Điểm đã đặt</option> : null}
        </NativeSelect>
      </FormField>
      {vector ? <VectorInputs id={id} label={label} value={vector} onChange={onChange} /> : null}
    </div>
  );
}

const AXES = ['Trái', 'Lên', 'Trước'];

/** Ba số theo hệ của xe; để trống hết thì bỏ giá trị. */
function VectorInputs({ id, label, value, onChange }: VectorFieldProps) {
  const vector = isVector(value) ? value : null;
  return (
    <div className="grid grid-cols-3 gap-2">
      {AXES.map((name, i) => (
        <label key={name} className="grid gap-1 text-xs text-muted-foreground">
          {name}
          <NumberInput
            id={`${id}-${i}`}
            aria-label={`${label}, ${name.toLowerCase()}`}
            value={vector?.[i] ?? null}
            onChange={(n) => {
              const next = [0, 1, 2].map((j) => (j === i ? (n ?? 0) : (vector?.[j] ?? 0)));
              onChange(next);
            }}
          />
        </label>
      ))}
    </div>
  );
}
