import { MISTAKE_LABELS, type MistakeType } from '@/features/simulation-settings';

import type { ExerciseReference, ExerciseReferences, ManualReferenceGroup } from '../types';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

/** Một mục giáo trình được trích ở một chỗ (bước, quy tắc, bài), kèm ghi chú của chỗ đó ("bước 13 – 17"). */
export interface RefChip {
  group: ManualReferenceGroup;
  item: ExerciseReference;
  note: string | null;
  /** "§8.6 bước 1 – 3" */
  label: string;
}

export interface RefNode {
  id: string;
  /** "Giai đoạn 2 · Bước 3: Nhả phanh tay…" — hiện ở dòng "Đang xem từ". */
  where: string;
  title: string;
  /** Số bước (chỉ dòng bước). */
  order?: number;
  refs: RefChip[];
}

export interface StageInfo {
  number: number;
  scenarioCode?: string;
  scenarioName?: string;
  /** Bước bắt buộc theo kịch bản (để hiện cả bước chưa ghi mục giáo trình). */
  steps: { order: number; instruction: string }[];
  /** Loại lỗi các quy tắc chấm của giai đoạn (để hiện cả quy tắc không có mục riêng, chữ mờ). */
  rules?: string[];
}

export interface RefStage {
  number: number;
  title: string;
  /** "S06-F16D" */
  shortCode?: string;
  steps: RefNode[];
  rules: RefNode[];
  count: number;
}

export interface RefTree {
  exercise: RefNode;
  stages: RefStage[];
  total: number;
}

/**
 * Chỉ giữ tham chiếu tới mục cụ thể của giáo trình: bỏ cả chương ("ch.10" → mã "10"), mục không có trong mục lục và
 * nguồn khác (SRS, giá trị của nhóm) — người soạn bài cần xem trang của mục, không cần các nguồn mặc định này.
 */
const isSectionRef = (item: ExerciseReference) => Boolean(item.sectionCode) && !/^\d+$/.test(item.code);

const STEP_RE = /· Bước (\d+):/;
const RULE_RE = /· Quy tắc (.+)$/;

/**
 * Đảo "mục → chỗ dùng" của API thành cây Bài tập → Giai đoạn → Bước / Quy tắc → mục giáo trình.
 * `scenario`: cây của một kịch bản (đọc qua bài học cùng mã, một giai đoạn): nút đầu là mục giáo trình của kịch bản, bỏ chữ
 * "Giai đoạn 1" ở dòng "Đang xem từ".
 */
export function buildReferenceTree(
  data: ExerciseReferences,
  stages: readonly StageInfo[],
  subject: 'exercise' | 'scenario' = 'exercise',
): RefTree {
  const scenario = subject === 'scenario';
  const at = (n: number) => (scenario ? '' : `Giai đoạn ${n} · `);
  const exercise: RefChip[] = [];
  const steps = new Map<string, RefChip[]>();
  const rules = new Map<string, RefChip[]>();
  // mục của cả kịch bản theo giai đoạn: quy tắc chỉ chép lại mục này thì không phải tham chiếu riêng
  const stageItems = new Map<number, Set<ExerciseReference>>();
  const push = (map: Map<string, RefChip[]>, key: string, chip: RefChip) => {
    const list = map.get(key) ?? [];
    if (!list.some((c) => c.item === chip.item && c.note === chip.note)) list.push(chip);
    map.set(key, list);
  };

  for (const group of data.manuals)
    for (const item of group.items) {
      if (!isSectionRef(item)) continue;
      for (const use of item.uses) {
        const chip: RefChip = { group, item, note: use.note, label: chipLabel(item, use.note) };
        // kịch bản: mục của cả kịch bản (STAGE) và quy trình của bài học cùng mã gộp vào nút đầu
        if (use.kind === 'STAGE' && use.stageNumber != null) {
          const set = stageItems.get(use.stageNumber) ?? new Set();
          set.add(item);
          stageItems.set(use.stageNumber, set);
        }
        if (use.kind === 'EXERCISE' || (scenario && use.kind === 'STAGE')) {
          if (!exercise.some((c) => c.item === item && c.note === use.note)) exercise.push(chip);
        } else if (use.kind === 'STEP' && use.stageNumber != null) {
          const order = STEP_RE.exec(use.label)?.[1];
          if (order) push(steps, `${use.stageNumber}:${order}`, chip);
        } else if (use.kind === 'RULE' && use.stageNumber != null) {
          const key = RULE_RE.exec(use.label)?.[1];
          if (key) push(rules, `${use.stageNumber}:${key}`, chip);
        }
        // bài tập: STAGE (mục của cả kịch bản) không hiện riêng, bước và quy tắc đã trỏ tới mục cụ thể hơn
      }
    }

  const sort = (list: RefChip[]) =>
    list.sort((a, b) => a.item.code.localeCompare(b.item.code, 'vi', { numeric: true }));

  const outStages = stages.map<RefStage>((s) => {
    const stepNodes = s.steps.map<RefNode>((st) => ({
      id: `s${s.number}-b${st.order}`,
      where: `${at(s.number)}Bước ${st.order}: ${st.instruction}`,
      title: st.instruction,
      order: st.order,
      refs: sort(steps.get(`${s.number}:${st.order}`) ?? []),
    }));
    // bước có trong tham chiếu nhưng không còn trong kịch bản đang soạn (bài chưa lưu lại) vẫn hiện để không mất mục
    for (const [key, refs] of steps) {
      const [n, order] = key.split(':').map(Number);
      if (n !== s.number || stepNodes.some((x) => x.order === order)) continue;
      stepNodes.push({
        id: `s${n}-b${order}`,
        where: `${at(n)}Bước ${order}`,
        title: '',
        order,
        refs,
      });
    }
    stepNodes.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    // quy tắc: chỉ giữ mục khác mục của cả kịch bản (hiện mọi quy tắc nguồn ghi đúng mục của kịch bản); không còn mục → chữ mờ
    const own = stageItems.get(s.number);
    const ruleKeys = [...new Set(s.rules ?? [])];
    for (const key of rules.keys()) {
      const [n, ruleKey = ''] = splitOnce(key);
      if (Number(n) === s.number && !ruleKeys.includes(ruleKey)) ruleKeys.push(ruleKey);
    }
    const ruleNodes = ruleKeys.map<RefNode>((ruleKey) => {
      const title = MISTAKE_LABELS[ruleKey as MistakeType] ?? ruleKey;
      const refs = (rules.get(`${s.number}:${ruleKey}`) ?? []).filter((c) => c.note || !own?.has(c.item));
      return {
        id: `s${s.number}-r${ruleKey}`,
        where: `${at(s.number)}Quy tắc: ${title}`,
        title,
        refs: sort(refs),
      };
    });
    return {
      number: s.number,
      title: s.scenarioName ?? 'Kịch bản',
      shortCode: scenarioDisplayCode(s.scenarioCode),
      steps: stepNodes,
      rules: ruleNodes,
      count: [...stepNodes, ...ruleNodes].reduce((a, x) => a + x.refs.length, 0),
    };
  });

  return {
    exercise: {
      id: 'ex',
      where: scenario ? 'Kịch bản · Mục giáo trình' : 'Bài tập · Quy trình tham chiếu',
      title: scenario ? 'Mục giáo trình' : 'Quy trình tham chiếu',
      refs: exercise,
    },
    stages: outStages,
    total: exercise.length + outStages.reduce((a, s) => a + s.count, 0),
  };
}

function chipLabel(item: ExerciseReference, note: string | null) {
  return note ? `${item.display} ${note}` : item.display;
}

function splitOnce(key: string): [string, string] {
  const at = key.indexOf(':');
  return [key.slice(0, at), key.slice(at + 1)];
}
