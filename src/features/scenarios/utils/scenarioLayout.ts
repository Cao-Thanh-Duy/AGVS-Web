/**
 * Bố cục sơ đồ kịch bản (W-05 chi tiết, chỉ xem). Toạ độ khung vẽ trước khi phóng:
 *
 *   [Kịch bản]──▶ (●) Mục tiêu 1 ───────────▶ (●) Mục tiêu 2 ──▶ [Hoàn thành]
 *   [Chấm điểm]    ├─ [bước 1]                 ├─ [bước 5]
 *   [Sự cố khác]   ├─ [bước 2] ┄┄ (sự cố)      ╰─ [bước 6]
 *                  ╰─ [bước 3]
 *
 * Sự cố có trigger "khi tới bước n" gắn cạnh bước đó; sự cố theo thời gian / vị trí nằm ở thẻ bên trái.
 */
import type { Scenario } from '../types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const HEAD = { w: 300, h: 48 };
export const STEP = { w: 300, h: 96, gap: 14 };
export const FAULT = { w: 240, h: 48 };
export const SIDE = { w: 300 };
const COL_GAP = 110;
const SPINE_X = HEAD.h / 2;
const STEP_X = SPINE_X + 32;
const FAULT_GAP = 36;
const STEPS_TOP = HEAD.h + 28;
const SIDE_GAP = 24;
const ROW = 30;

export interface StepBox {
  order: number;
  rect: Rect;
  fault: Rect | null;
}

export interface ObjectiveBox {
  order: number;
  head: Rect;
  spineX: number;
  steps: StepBox[];
}

export interface ScenarioLayout {
  info: Rect;
  rules: Rect;
  faults: Rect | null;
  objectives: ObjectiveBox[];
  done: Rect;
  width: number;
  height: number;
}

/** Mục tiêu theo thứ tự, mỗi mục tiêu kèm bước của nó; kịch bản không có mục tiêu thì gom hết bước vào một mục. */
export function objectiveGroups(s: Scenario) {
  const orders = s.objectives.length > 0 ? [...s.objectives].sort((a, b) => a.order - b.order) : [null];
  const steps = [...s.steps].sort((a, b) => a.order - b.order);
  return orders.map((o, i) => ({
    objective: o,
    order: o?.order ?? i + 1,
    steps: o ? steps.filter((st) => st.objectiveOrder === o.order) : steps,
  }));
}

export function layoutScenario(s: Scenario): ScenarioLayout {
  const stepFaults = new Set(
    s.faultOptions
      .filter((f) => f.defaultTrigger.kind === 'STEP_REACHED')
      .map((f) => f.defaultTrigger.stepOrder),
  );
  const otherFaults = s.faultOptions.filter((f) => f.defaultTrigger.kind !== 'STEP_REACHED').length;

  const info: Rect = { x: 0, y: 0, w: SIDE.w, h: 292 };
  const rules: Rect = { x: 0, y: info.h + SIDE_GAP, w: SIDE.w, h: 64 + s.ruleOptions.length * ROW };
  const faults: Rect | null =
    otherFaults > 0 ? { x: 0, y: rules.y + rules.h + SIDE_GAP, w: SIDE.w, h: 60 + otherFaults * 52 } : null;

  let x = SIDE.w + COL_GAP;
  let bottom = (faults ?? rules).y + (faults ?? rules).h;
  const objectives = objectiveGroups(s).map((g) => {
    const head: Rect = { x, y: 0, w: HEAD.w, h: HEAD.h };
    const hasFault = g.steps.some((st) => stepFaults.has(st.order));
    const steps = g.steps.map((st, k) => {
      const rect: Rect = { x: x + STEP_X, y: STEPS_TOP + k * (STEP.h + STEP.gap), w: STEP.w, h: STEP.h };
      const fault = stepFaults.has(st.order)
        ? { x: rect.x + STEP.w + FAULT_GAP, y: rect.y + (STEP.h - FAULT.h) / 2, w: FAULT.w, h: FAULT.h }
        : null;
      return { order: st.order, rect, fault };
    });
    const last = steps[steps.length - 1];
    if (last) bottom = Math.max(bottom, last.rect.y + last.rect.h);
    const box: ObjectiveBox = { order: g.order, head, spineX: x + SPINE_X, steps };
    x += Math.max(HEAD.w, STEP_X + STEP.w + (hasFault ? FAULT_GAP + FAULT.w : 0)) + COL_GAP;
    return box;
  });

  const done: Rect = { x, y: 0, w: 280, h: 196 };
  return {
    info,
    rules,
    faults,
    objectives,
    done,
    width: done.x + done.w,
    height: Math.max(bottom, done.h),
  };
}

/** Đường nối (SVG path) — nét vuông góc, góc bo r. */
export function edges(l: ScenarioLayout): { solid: string[]; dashed: string[]; arrows: string[] } {
  const r = 12;
  const mid = HEAD.h / 2;
  const arrows: string[] = [];
  const solid: string[] = [];
  const dashed: string[] = [];
  // thẻ kịch bản → mục tiêu → … → hoàn thành, theo hàng tiêu đề
  const heads = l.objectives.map((o) => o.head);
  let from = l.info.x + l.info.w;
  for (const h of [...heads, l.done]) {
    arrows.push(`M ${from} ${mid} H ${h.x - 4}`);
    from = h.x + h.w;
  }
  for (const o of l.objectives) {
    const last = o.steps[o.steps.length - 1];
    if (!last) continue;
    const yEnd = last.rect.y + last.rect.h / 2;
    for (const st of o.steps) {
      const y = st.rect.y + st.rect.h / 2;
      solid.push(
        st === last
          ? `M ${o.spineX} ${o.head.h} V ${yEnd - r} Q ${o.spineX} ${yEnd} ${o.spineX + r} ${yEnd} H ${st.rect.x}`
          : `M ${o.spineX} ${y} H ${st.rect.x}`,
      );
      if (st.fault) dashed.push(`M ${st.rect.x + st.rect.w} ${y} H ${st.fault.x}`);
    }
  }
  return { solid, dashed, arrows };
}
