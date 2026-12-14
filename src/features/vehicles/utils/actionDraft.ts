import type {
  ActionParam,
  ActionStep,
  ActionType,
  ComponentAction,
  ComponentActionInput,
  StepMotion,
  Vector,
  VehicleComponent,
  VehicleModel,
} from '../types';

// Luật soạn hoạt động (contract.54). Kiểm tra giá trị do máy chủ làm theo định nghĩa tham số, Web không viết lại.

export const MAX_STEPS = 20;
export const MAX_MOTIONS = 20;
/** Bản mô phỏng mở hoạt động bằng phím 1 – 9 nên mỗi bộ phận chỉ hiện được 9. */
export const MAX_ACTIONS = 9;

export interface ActionDraft {
  id: string | null;
  componentId: string;
  displayOrder: number;
  /** Bản đã mở để sửa; người khác lưu trước thì máy chủ báo, không ghi đè. */
  rowVersion: string | null;
  title: string;
  source: string;
  dataNote: string;
  steps: ActionStep[];
}

export const emptyStep = (): ActionStep => ({
  caption: '',
  source: null,
  note: null,
  camera: null,
  holdSec: 0.8,
  minDurationSec: 1.5,
  motions: [],
});

export const newDraft = (componentId: string, displayOrder: number): ActionDraft => ({
  id: null,
  componentId,
  displayOrder,
  rowVersion: null,
  title: '',
  source: '',
  dataNote: '',
  steps: [emptyStep()],
});

export const toDraft = (a: ComponentAction): ActionDraft => ({
  id: a.id,
  componentId: a.componentId,
  displayOrder: a.displayOrder,
  rowVersion: a.rowVersion ?? null,
  title: a.title,
  source: a.source ?? '',
  dataNote: a.dataNote ?? '',
  steps: a.steps,
});

export const toBody = (d: ActionDraft): ComponentActionInput => ({
  title: d.title.trim(),
  source: d.source.trim() || null,
  dataNote: d.dataNote.trim() || null,
  displayOrder: d.displayOrder,
  steps: d.steps,
  rowVersion: d.rowVersion,
});

/** "steps[0].motions[1].params.axis" → "Bước 1, chuyển động 2: ". Câu báo của máy chủ không nói ở bước nào. */
export function errorPlace(field: string): string {
  const step = /^steps\[(\d+)\]/.exec(field)?.[1];
  const motion = /\.motions\[(\d+)\]/.exec(field)?.[1];
  if (step === undefined) return '';
  return `Bước ${Number(step) + 1}${motion === undefined ? '' : `, chuyển động ${Number(motion) + 1}`}: `;
}

type Nodes = VehicleModel['nodes'];

/**
 * Mảnh con đi theo mảnh cha trong file nên không được nằm chung một chuyển động: cả hai cùng xoay thì con xoay gấp đôi. Giữ mảnh cha.
 */
export function topPieces(pieces: readonly string[], nodes: Nodes): string[] {
  const parents = new Map(nodes.map((n) => [n.name, n.parent ?? null]));
  const chosen = new Set(pieces);
  return [...chosen].filter((piece) => {
    let at = parents.get(piece);
    for (let i = 0; at && i <= nodes.length; i++) {
      if (chosen.has(at)) return false;
      at = parents.get(at);
    }
    return true;
  });
}

/** Mảnh mặc định của chuyển động mới: của bộ phận và mọi bộ phận con. */
export function componentPieces(id: string, components: readonly VehicleComponent[], nodes: Nodes): string[] {
  const ids = new Set([id]);
  // cây tối đa 3 cấp nên hai lượt là tới lá
  for (let level = 0; level < 2; level++)
    for (const c of components) if (c.parentId && ids.has(c.parentId)) ids.add(c.id);
  return topPieces(
    components.filter((c) => ids.has(c.id)).flatMap((c) => c.nodes ?? []),
    nodes,
  );
}

/** Giá trị mặc định ghi dạng chữ trong định nghĩa; ô không có mặc định thì để trống. */
function defaultOf(p: ActionParam): unknown {
  if (p.defaultValue == null) return undefined;
  if (p.type === 'NUMBER') return Number(p.defaultValue);
  if (p.type === 'BOOLEAN') return p.defaultValue === 'true';
  return p.defaultValue;
}

/** Thời lượng lúc mới thêm; kiểu lạ dùng 2 giây. Nhãn và tô sáng để 0 = tới hết bước. */
const START_DURATION: Record<string, number> = { HIGHLIGHT: 0, LABEL: 0, LIGHT: 3 };

export function newMotion(
  type: ActionType,
  pieces: readonly string[],
  preset: Record<string, unknown> = {},
): StepMotion {
  const params: Record<string, unknown> = {};
  for (const p of type.params) {
    const value = defaultOf(p);
    if (value !== undefined) params[p.key] = value;
  }
  return {
    typeCode: type.code,
    nodes: type.requiresNodes ? [...pieces] : [],
    params: { ...params, ...preset },
    delaySec: 0,
    durationSec: START_DURATION[type.code] ?? 2,
    role: 'PRIMARY',
  };
}

interface PresetContext {
  /** Hộp bao mảnh vừa bấm. */
  box: { min: Vector; max: Vector } | null;
  /** Tên bộ phận, làm chữ của nhãn. */
  name: string;
  clips: VehicleModel['clips'];
}

/** Giá trị điền sẵn khi thêm bằng công cụ, để chạy được ngay; Trượt, Xoay bắt đầu từ 0 rồi kéo trên model. */
export function presetOf(typeCode: string, { box, name, clips }: PresetContext): Record<string, unknown> {
  switch (typeCode) {
    case 'TRANSLATE':
      return { axis: [0, 1, 0], toM: 0 };
    case 'ROTATE':
      return { axis: [0, 1, 0], toDeg: 0 };
    case 'SPIN': {
      // Bánh xe, cánh quạt dẹt theo trục quay: lấy chiều mỏng nhất của mảnh
      const sizes = box ? box.max.map((x, i) => x - (box.min[i] ?? 0)) : [0, 1, 1];
      const thin = sizes.indexOf(Math.min(...sizes));
      return { axis: [0, 1, 2].map((i) => (i === thin ? 1 : 0)), degPerSec: 180 };
    }
    case 'LIGHT':
      return { mode: 'ON' };
    case 'SHAKE':
      return { amplitudeM: 0.005 };
    case 'LABEL':
      return { text: name.slice(0, 60) };
    case 'CLIP':
      return clips[0] ? { clip: clips[0].name } : {};
    default:
      return {};
  }
}

/** Animation có sẵn: thời lượng theo file và tốc độ, máy chủ cũng tính lại như vậy. */
export function clipDuration(m: StepMotion, clips: VehicleModel['clips']): number | null {
  const clip = clips.find((c) => c.name === m.params?.clip);
  if (m.typeCode !== 'CLIP' || !clip) return null;
  const speed = Number(m.params?.speed ?? 1);
  return speed > 0 ? Math.round((clip.durationSec / speed) * 100) / 100 : null;
}

/** Chuyển động trỏ tới mảnh hoặc animation mà bản model đang dùng không có (thường sau khi đổi model). */
export function isBroken(m: StepMotion, model: Pick<VehicleModel, 'nodes' | 'clips'>): boolean {
  const known = new Set(model.nodes.map((n) => n.name));
  const clip = m.params?.clip;
  return (
    (m.nodes ?? []).some((n) => !known.has(n)) ||
    (m.typeCode === 'CLIP' && typeof clip === 'string' && !model.clips.some((c) => c.name === clip))
  );
}

/** Chỗ hỏng đầu tiên, để mở sẵn khi đi từ danh sách "Còn thiếu". */
export function firstBroken(steps: readonly ActionStep[], model: Pick<VehicleModel, 'nodes' | 'clips'>) {
  for (const [step, s] of steps.entries())
    for (const [motion, m] of (s.motions ?? []).entries()) if (isBroken(m, model)) return { step, motion };
  return null;
}

/** Đổi chỗ hai phần tử liền nhau; ra ngoài danh sách thì trả nguyên. */
export function swapped<T>(list: readonly T[], index: number, by: 1 | -1): T[] {
  const next = [...list];
  const a = next[index];
  const b = next[index + by];
  if (a === undefined || b === undefined) return next;
  next[index] = b;
  next[index + by] = a;
  return next;
}

/** Ô ít khi phải đổi: có sẵn mặc định, cất vào Nâng cao. Tham số mới của máy chủ không có trong đây thì hiện luôn. */
const ADVANCED = new Set(['fromDeg', 'fromM', 'ease', 'arrow', 'frequencyHz', 'offset', 'reverse']);
export const isAdvanced = (p: ActionParam) => ADVANCED.has(p.key);
