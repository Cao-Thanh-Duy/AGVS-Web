import type { Scenario } from '@/features/scenarios';

import type { ExerciseStageInput } from '../types';

import { branchesOf, checkContinuity } from './continuity';

export interface ScenarioSuggestion {
  scenario: Scenario;
  /** Chỗ lệch phát sinh nếu nối kịch bản này vào cuối bài; rỗng = nối liền. */
  differences: string[];
  /** Cách làm hợp nhất của kịch bản này; undefined khi kịch bản chỉ có một cách làm. */
  branch?: string;
}

export interface StageSuggestions {
  /** Bắt đầu đúng trạng thái giai đoạn cuối kết thúc. */
  matching: ScenarioSuggestion[];
  /** Không có kịch bản khớp hẳn thì vài kịch bản lệch ít nhất. */
  nearest: ScenarioSuggestion[];
}

const MAX_NEAREST = 3;

/**
 * Kịch bản nên thêm sau giai đoạn cuối của bài. Dùng đúng phép so của cảnh báo liền mạch (`checkContinuity`) trên cả chuỗi, nên kịch
 * bản ghi "khớp" thì thêm vào không phát sinh chip "chưa liền mạch". undefined: chưa đủ dữ liệu để so (bài trống, giai đoạn cuối chưa
 * tải xong hoặc kịch bản của nó chưa có bảng trạng thái).
 */
export function suggestNextScenarios(
  stages: readonly ExerciseStageInput[],
  scenarios: ReadonlyMap<string, Scenario>,
  candidates: readonly Scenario[],
): StageSuggestions | undefined {
  const last = [...stages].sort((a, b) => a.stageNumber - b.stageNumber).at(-1);
  if (!last || !scenarios.get(last.scenarioId)?.stateVariants?.length) return undefined;

  const total = (list: ReturnType<typeof checkContinuity>) =>
    list.reduce((sum, c) => sum + c.differences.length, 0);
  const current = checkContinuity(stages, scenarios);
  const before = total(current);
  const known = new Set(current.flatMap((c) => c.differences));

  const scored = candidates.flatMap((scenario) => {
    // lặp lại ngay kịch bản vừa làm thì không phải bước tiếp theo, dù trạng thái có khớp
    if (!scenario.stateVariants?.length || scenario.id === last.scenarioId) return [];
    const next = { ...last, stageNumber: last.stageNumber + 1, scenarioId: scenario.id, branch: null };
    const chain = checkContinuity([...stages, next], new Map(scenarios).set(scenario.id, scenario));
    const link = chain.find((c) => c.toStage === next.stageNumber);
    if (!link) return [];
    const added = total(chain) - before;
    // khớp: cặp mới không lệch và không đẩy thêm chỗ lệch về cặp trước (giai đoạn cuối phải đổi cách làm mới khớp kịch bản này)
    const matches = link.differences.length === 0 && added <= 0;
    const suggestion: ScenarioSuggestion = {
      scenario,
      differences: matches ? [] : chain.flatMap((c) => c.differences).filter((d) => !known.has(d)),
      branch: branchesOf(scenario).length > 1 ? (link.toBranch ?? undefined) : undefined,
    };
    return [{ suggestion, added, matches }];
  });

  const matching = scored.filter((s) => s.matches);
  return {
    matching: matching.map((s) => s.suggestion),
    nearest: matching.length
      ? []
      : scored
          .sort((a, b) => a.added - b.added) // sort ổn định: cùng mức lệch giữ thứ tự mã kịch bản
          .slice(0, MAX_NEAREST)
          .map((s) => s.suggestion),
  };
}
