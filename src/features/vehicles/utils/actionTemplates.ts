import { DoorOpen, Lightbulb, LogOut, MoveUp, Orbit, type LucideIcon } from 'lucide-react';

import type { ActionStep, ActionType, StepMotion, Vector } from '../types';

import { emptyStep, newMotion, presetOf } from './actionDraft';

interface Box {
  min: Vector;
  max: Vector;
}

interface Context {
  types: readonly ActionType[];
  piece: string;
  /** Hộp bao mảnh vừa bấm và cả model, ở tư thế gốc. */
  box: Box;
  whole: Box;
  /** Tên bộ phận, viết thường. */
  name: string;
}

export interface ActionTemplate {
  id: string;
  label: string;
  icon: LucideIcon;
  prompt: string;
  build: (c: Context) => { title: string; steps: ActionStep[] };
}

const at = (v: Vector, i: number) => v[i] ?? 0;
const size = (b: Box, i: number) => at(b.max, i) - at(b.min, i);
const middle = (b: Box, i: number) => (at(b.max, i) + at(b.min, i)) / 2;
const cm5 = (x: number) => Math.round(x * 20) / 20;
const along = (i: number, sign = 1): Vector => [0, 1, 2].map((j) => (j === i ? sign : 0));
/** Cửa hông nằm dọc xe (trục Z), cửa trước / sau nằm ngang xe (trục X). */
const doorAxis = (b: Box) => (size(b, 2) >= size(b, 0) ? 2 : 0);

function motion(
  { types, piece }: Context,
  code: string,
  params: Record<string, unknown>,
  durationSec: number,
): StepMotion[] {
  const type = types.find((t) => t.code === code);
  return type ? [{ ...newMotion(type, [piece], params), durationSec }] : [];
}

const step = (caption: string, motions: StepMotion[]): ActionStep => ({ ...emptyStep(), caption, motions });

/** Mẫu chỉ điền sẵn số theo cỡ và chỗ của mảnh vừa bấm; lưu xuống là hoạt động bình thường, sửa gì cũng được. */
export const ACTION_TEMPLATES: readonly ActionTemplate[] = [
  {
    id: 'sliding-door',
    label: 'Cửa trượt',
    icon: LogOut,
    prompt: 'Bấm cánh cửa trượt',
    build(c) {
      const i = doorAxis(c.box);
      const toM = Math.max(cm5(size(c.box, i) * 0.9), 0.05);
      return {
        title: `Mở ${c.name}`,
        steps: [
          step(
            i === 2 ? `Trượt ${c.name} về phía đuôi xe.` : `Trượt ${c.name} sang ngang.`,
            motion(c, 'TRANSLATE', { axis: along(i, i === 2 ? -1 : 1), toM }, 1.5),
          ),
          step('Cửa đã mở hẳn.', motion(c, 'LABEL', { text: 'Đã mở' }, 0)),
        ],
      };
    },
  },
  {
    id: 'hinged-door',
    label: 'Cửa bản lề',
    icon: DoorOpen,
    prompt: 'Bấm cánh cửa bản lề',
    build(c) {
      const i = doorAxis(c.box);
      // Bản lề ở mép phía trước (hoặc mép trái), cửa mở ra ngoài thân xe
      const pivot = [0, 1, 2].map(
        (j) => Math.round((j === i ? at(c.box.max, j) : middle(c.box, j)) * 1000) / 1000,
      );
      const other = i === 2 ? 0 : 2;
      const outward = middle(c.box, other) >= middle(c.whole, other) ? 1 : -1;
      const toDeg = 90 * outward * (i === 2 ? -1 : 1);
      return {
        title: `Mở ${c.name}`,
        steps: [
          step(`Kéo ${c.name} ra ngoài.`, motion(c, 'ROTATE', { axis: along(1), pivot, toDeg }, 1.5)),
          step('Cửa đã mở hẳn.', motion(c, 'LABEL', { text: 'Đã mở' }, 0)),
        ],
      };
    },
  },
  {
    id: 'wheel',
    label: 'Quay bánh xe',
    icon: Orbit,
    prompt: 'Bấm bánh xe',
    build: (c) => ({
      title: `Quay ${c.name}`,
      steps: [
        step(
          'Bánh xe quay khi xe chạy.',
          motion(c, 'SPIN', presetOf('SPIN', { box: c.box, name: c.name, clips: [] }), 3),
        ),
      ],
    }),
  },
  {
    id: 'lamp',
    label: 'Bật đèn',
    icon: Lightbulb,
    prompt: 'Bấm đèn',
    build: (c) => ({
      title: `Bật ${c.name}`,
      steps: [step('Đèn sáng khi bật công tắc.', motion(c, 'LIGHT', { mode: 'ON' }, 3))],
    }),
  },
  {
    id: 'pin',
    label: 'Nhấc chốt',
    icon: MoveUp,
    prompt: 'Bấm chốt',
    build(c) {
      const toM = Math.min(Math.max(cm5(size(c.box, 1) * 0.8), 0.05), 0.3);
      return {
        title: `Nhấc ${c.name}`,
        steps: [step('Nhấc chốt lên khỏi lỗ.', motion(c, 'TRANSLATE', { axis: along(1), toM }, 1))],
      };
    },
  },
];
