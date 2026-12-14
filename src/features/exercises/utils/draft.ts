import {
  severityOf,
  type MistakeType,
  type ScoringSettings,
  type WeatherPreset,
} from '@/features/simulation-settings';
import type { Scenario } from '@/features/scenarios';

import type {
  CompletionCondition,
  EvaluationRule,
  ExerciseStageInput,
  ExerciseVersionInput,
  Trigger,
} from '../types';

/** Lỗi theo đường dẫn field, vd. "stages.0.routeCode", "stages.1.rules.2.penalty". */
export type Errors = Record<string, string>;

export type Draft = ExerciseVersionInput;

export const COLLISION: MistakeType = 'COLLISION_CRITICAL';
/** Quy tắc va chạm tàu bay / người luôn CRITICAL, không tắt, không hạ mức (BR-16). */
export const isCollisionRule = (r: EvaluationRule) => r.mistakeType === COLLISION;

export function emptyDraft(scoring: ScoringSettings | undefined): Draft {
  return {
    name: '',
    learningObjective: '',
    referenceProcedure: '',
    timeOfDay: 'DAY',
    timeLimitMin: scoring?.timeLimitMin.default ?? 15,
    speedLimitKmh: 5,
    passThreshold: scoring?.passThreshold.default ?? 80,
    stages: [],
    rowVersion: null,
  };
}

export function penaltyRange(scoring: ScoringSettings | undefined, type: string | null | undefined) {
  const rule = scoring?.rules.find((r) => r.mistakeType === type);
  return { min: rule?.minPenalty ?? 0, max: rule?.maxPenalty ?? 100, fallback: rule?.defaultPenalty ?? 10 };
}

type RuleOption = Scenario['ruleOptions'][number];

/** Quy tắc của cả bài (hết giờ, MSG-41): gắn được ở mọi kịch bản, không nằm trong bảng của kịch bản. */
const TIME_LIMIT: MistakeType = 'TIME_LIMIT';
// contract.40: quá thời gian ước tính của giai đoạn — như TIME_LIMIT, gắn được vào mọi giai đoạn
const STAGE_OVERTIME: MistakeType = 'STAGE_OVERTIME';

/** Stage cần đèn pha: bài ban đêm hoặc stage có mưa / sương (lúc vào hoặc đổi giữa chừng). */
export function isDarkOrWet(
  timeOfDay: Draft['timeOfDay'],
  stage: Pick<ExerciseStageInput, 'startWeatherPresetId' | 'weatherChange'>,
  presets: readonly WeatherPreset[],
): boolean {
  if (timeOfDay === 'NIGHT') return true;
  const wet = (id: string | undefined) => {
    const p = presets.find((x) => x.id === id);
    return p?.weather === 'RAIN' || p?.weather === 'FOG';
  };
  return wet(stage.startWeatherPresetId) || wet(stage.weatherChange?.presetId);
}

/**
 * Loại lỗi gắn được vào stage (BE-RULES, contract.19): bắt buộc + tuỳ chọn của kịch bản, đèn khi đêm / mưa / sương, xử lý sự cố khi
 * stage có sự cố, hết giờ của cả bài. Backend từ chối loại lỗi ngoài danh sách này.
 */
export function ruleOptionsFor(
  scenario: Scenario | undefined,
  darkOrWet: boolean,
  hasFault: boolean,
): RuleOption[] {
  return (scenario?.ruleOptions ?? []).filter(
    (o) =>
      o.requirement !== 'CONDITIONAL' ||
      (o.condition === 'NIGHT_OR_WEATHER' && darkOrWet) ||
      (o.condition === 'FAULT' && hasFault),
  );
}

export function allowedRuleKeys(
  scenario: Scenario | undefined,
  darkOrWet: boolean,
  hasFault: boolean,
): Set<string> {
  return new Set([
    TIME_LIMIT,
    STAGE_OVERTIME,
    ...ruleOptionsFor(scenario, darkOrWet, hasFault).map((o) => o.ruleKey),
  ]);
}

export const isRequiredRule = (scenario: Scenario | undefined, key: string | null | undefined) =>
  Boolean(scenario?.ruleOptions.some((o) => o.ruleKey === key && o.requirement === 'REQUIRED'));

/** Quy tắc dựng từ mẫu của kịch bản; điểm trừ = điểm trừ của kịch bản, OVERSPEED lấy ngưỡng giới hạn tốc độ của bài. */
export function ruleFromOption(
  o: RuleOption,
  scoring: ScoringSettings | undefined,
  speedLimitKmh: number,
): EvaluationRule {
  const overspeed = o.ruleKey === 'OVERSPEED';
  // điểm trừ riêng của kịch bản (W-06, contract.20), không có thì mặc định score_rules; mức độ suy từ điểm trừ (contract.21)
  const penalty = o.penalty ?? penaltyRange(scoring, o.ruleKey).fallback;
  const dangerous = !!scoring?.rules.find((r) => r.mistakeType === o.ruleKey)?.critical;
  return {
    kind: 'MISTAKE',
    mistakeType: o.ruleKey,
    triggerEvent: o.triggerEvent,
    detectionMethod: o.detectionMethod,
    thresholdValue: overspeed ? speedLimitKmh : null,
    durationSec: overspeed ? 2 : null,
    severity: severityOf(penalty, dangerous || o.ruleKey === COLLISION),
    penalty,
    feedbackMessage: overspeed ? `Vượt quá giới hạn ${speedLimitKmh} km/h.` : o.feedbackMessage,
    source: o.ruleKey === COLLISION ? 'SRS BR-16' : 'prototype value',
  };
}

/** Quy tắc mặc định của stage mới: mọi quy tắc bắt buộc và tuỳ chọn của kịch bản (đúng các lỗi bài học trong mô phỏng ghi). */
export function defaultRules(
  scenario: Scenario,
  scoring: ScoringSettings | undefined,
  speedLimitKmh: number,
): EvaluationRule[] {
  return ruleOptionsFor(scenario, false, false).map((o) => ruleFromOption(o, scoring, speedLimitKmh));
}

/**
 * Trước khi lưu: bỏ quy tắc không còn áp dụng (đổi ban ngày / trời quang, bỏ sự cố…) và thêm quy tắc bắt buộc còn thiếu, để
 * Backend không từ chối vì điều kiện của stage đã đổi.
 */
export function normalizeRules(
  draft: Draft,
  scenarios: ReadonlyMap<string, Scenario>,
  presets: readonly WeatherPreset[],
  scoring: ScoringSettings | undefined,
): Draft {
  return {
    ...draft,
    stages: draft.stages.map((raw) => {
      const stage = { ...raw, completionConditions: normalizeConditions(raw.completionConditions) };
      const scenario = scenarios.get(stage.scenarioId);
      if (!scenario) return stage;
      const allowed = allowedRuleKeys(
        scenario,
        isDarkOrWet(draft.timeOfDay, stage, presets),
        stage.fault != null,
      );
      const kept = stage.rules.filter(
        (r) => r.kind !== 'MISTAKE' || r.mistakeType == null || allowed.has(r.mistakeType),
      );
      const present = new Set(kept.map((r) => r.mistakeType));
      const missing = scenario.ruleOptions
        .filter((o) => o.requirement === 'REQUIRED' && !present.has(o.ruleKey))
        .map((o) => ruleFromOption(o, scoring, draft.speedLimitKmh));
      return { ...stage, rules: [...kept, ...missing] };
    }),
  };
}

/** Lời nhắc mặc định của các điều kiện hoàn thành. */
export const CONDITION_FEEDBACK = {
  steps: 'Chưa hoàn thành đúng thứ tự các bước.',
  safeStop: 'Chưa dừng hẳn và gài phanh tay khi kết thúc giai đoạn.',
  time: 'Quá thời gian cho phép của bài.',
} as const;

// Bản mô phỏng chấm ba loại này như nhau: bài học của kịch bản đã xong (ROUTE_FOLLOWED, FINAL_POSITION là dữ liệu cũ).
const STEP_TYPES: readonly CompletionCondition['type'][] = [
  'STEP_SEQUENCE',
  'ROUTE_FOLLOWED',
  'FINAL_POSITION',
];

/**
 * Điều kiện hoàn thành theo dạng Portal soạn (Duy 14/12): luôn có "làm xong mọi bước" + tuỳ chọn dừng hẳn gài phanh tay,
 * không quá thời gian cả bài. Bài cũ chọn "Đi đúng tuyến" / "Dừng đúng vị trí cuối" gộp về "làm xong mọi bước".
 */
export function normalizeConditions(list: readonly CompletionCondition[]): CompletionCondition[] {
  const steps = list.find((c) => STEP_TYPES.includes(c.type));
  const safe = list.find((c) => c.type === 'SAFETY_CONDITION');
  const time = list.find((c) => c.type === 'WITHIN_TIME_LIMIT');
  return [
    { type: 'STEP_SEQUENCE', feedbackWhenMissed: steps?.feedbackWhenMissed ?? CONDITION_FEEDBACK.steps },
    ...(safe
      ? [
          {
            type: 'SAFETY_CONDITION' as const,
            safetyCheckKey: 'PARKING_BRAKE_ON',
            feedbackWhenMissed: safe.feedbackWhenMissed,
          },
        ]
      : []),
    ...(time ? [{ type: 'WITHIN_TIME_LIMIT' as const, feedbackWhenMissed: time.feedbackWhenMissed }] : []),
  ];
}

/** Giai đoạn mới: làm xong mọi bước và dừng hẳn, gài phanh tay (như bản mô phỏng mặc định). */
export function defaultConditions(): CompletionCondition[] {
  return normalizeConditions([
    { type: 'STEP_SEQUENCE', feedbackWhenMissed: CONDITION_FEEDBACK.steps },
    { type: 'SAFETY_CONDITION', feedbackWhenMissed: CONDITION_FEEDBACK.safeStop },
  ]);
}

/** Stage mới lấy mặc định từ kịch bản: tuyến và điểm xuất phát đầu tiên, các bước bắt buộc (SRS 3.6.1). */
export function newStage(
  stageNumber: number,
  scenario: Scenario,
  presets: readonly WeatherPreset[],
  scoring: ScoringSettings | undefined,
  speedLimitKmh: number,
): ExerciseStageInput {
  const clear = presets.find((p) => p.status === 'ACTIVE' && p.weather === 'CLEAR');
  const first = clear ?? presets.find((p) => p.status === 'ACTIVE');
  return {
    stageNumber,
    scenarioId: scenario.id,
    startPointCode: scenario.startPointCodes?.[0] ?? null,
    engineRunningAtStart: null,
    attachedAtStart: null,
    routeCode: scenario.routeCodes?.[0] ?? '',
    endPointCode: null,
    requiredStepOrders: scenario.steps.filter((s) => s.mandatory).map((s) => s.order),
    fault: null,
    startWeatherPresetId: first?.id ?? '',
    weatherChange: null,
    rules: defaultRules(scenario, scoring, speedLimitKmh),
    completionConditions: defaultConditions(),
    weight: stageWeightRange(scoring).default,
  };
}

/** Khoảng trọng số giai đoạn do Training Manager đặt ở W-06 (contract.52, hội đồng 12/12); máy chủ cũ không trả thì 1 – 5, mặc định 1. */
export function stageWeightRange(scoring: ScoringSettings | undefined) {
  return scoring?.stageWeight ?? { default: 1, min: 1, max: 5 };
}

/**
 * Điểm trừ thật Backend chấm (contract.52, `WeightMath.Weighted`): điểm trừ × hệ số nhóm lỗi hiện hành, làm tròn, tối đa 100.
 * Bản nháp lưu sẽ chụp hệ số hiện hành nên dùng cài đặt W-06; bản đã lưu thì Backend trả sẵn `weightedPenalty`.
 */
export function weightedPenalty(
  scoring: ScoringSettings | undefined,
  type: string | null | undefined,
  penalty: number,
) {
  const group = scoring?.rules.find((r) => r.mistakeType === type)?.group;
  const weight = scoring?.groups?.find((g) => g.group === group)?.weight ?? 1;
  return Math.min(100, Math.floor(penalty * weight + 0.5));
}

export const renumber = (stages: ExerciseStageInput[]): ExerciseStageInput[] =>
  stages.map((s, i) => ({ ...s, stageNumber: i + 1 }));

const REQUIRED = (label: string) => `Ô ${label} là bắt buộc.`; // MSG-06

export function triggerError(t: Trigger): string | null {
  if (t.kind === 'TIME_SINCE_STAGE_START') {
    return t.seconds != null && t.seconds > 0 ? null : 'Nhập số giây lớn hơn 0.';
  }
  if (t.kind === 'ROUTE_POSITION') return t.routePositionCode?.trim() ? null : 'Nhập mã điểm trên tuyến.';
  return t.stepOrder != null ? null : 'Chọn bước.';
}

export function validateInfo(draft: Draft, vehicleId: string): Errors {
  const e: Errors = {};
  const name = draft.name.trim();
  if (!name) e['name'] = REQUIRED('Tên bài tập');
  else if (name.length < 3 || name.length > 120) e['name'] = 'Tên bài tập dài 3–120 ký tự.'; // MSG-07
  if (!draft.learningObjective.trim()) e['learningObjective'] = REQUIRED('Mục tiêu học tập');
  if (!vehicleId) e['vehicleId'] = REQUIRED('Xe');
  return e;
}

export function validateStages(draft: Draft, vehicleLabel: string): Errors {
  const e: Errors = {};
  if (draft.stages.length === 0)
    e['stages'] = `Bài tập cần ít nhất một giai đoạn, mỗi giai đoạn là kịch bản của xe ${vehicleLabel}.`; // MSG-71
  draft.stages.forEach((s, i) => {
    const at = `stages.${i}`;
    if (!s.routeCode.trim()) e[`${at}.routeCode`] = REQUIRED('Tuyến');
    if (!s.startWeatherPresetId) e[`${at}.startWeatherPresetId`] = REQUIRED('Thời tiết lúc bắt đầu');
    if (s.fault) {
      const msg = triggerError(s.fault.trigger);
      if (msg) e[`${at}.fault.trigger`] = msg;
    }
    if (s.weatherChange) {
      if (!s.weatherChange.presetId) e[`${at}.weatherChange.presetId`] = REQUIRED('Thời tiết sau khi đổi');
      const msg = triggerError(s.weatherChange.trigger);
      if (msg) e[`${at}.weatherChange.trigger`] = msg;
    }
  });
  return e;
}

/** Tốc độ tối đa của một stage: mục tiêu của kịch bản (vd. đẩy lùi 5 km/h), không có thì vùng nhanh nhất của xe. 0 = chưa biết. */
export function stageSpeedCap(scenario: Scenario | undefined): number {
  const zone = Math.max(0, ...(scenario?.speedZones ?? []).map((z) => z.limitKmh));
  const objective = (scenario?.objectives ?? [])
    .map((o) => o.maxSpeedKmh)
    .filter((v): v is number => v != null);
  if (zone === 0) return objective.length ? Math.min(...objective) : 0;
  return objective.length ? Math.min(zone, ...objective) : zone;
}

/**
 * Giới hạn tốc độ tối đa của bài, cùng công thức với Backend (ExerciseService.SpeedCap): bài = stage nhanh nhất,
 * nhưng không vượt vùng nhanh nhất nhỏ nhất qua các stage. Chưa chọn kịch bản nào → 40.
 */
export function exerciseSpeedCap(scenarios: Iterable<Scenario>): number {
  const list = [...scenarios];
  const zones = list
    .map((s) => Math.max(0, ...(s.speedZones ?? []).map((z) => z.limitKmh)))
    .filter((z) => z > 0);
  const stages = list.map(stageSpeedCap).filter((c) => c > 0);
  if (stages.length === 0) return 40;
  const fastest = Math.max(...stages);
  return zones.length ? Math.min(fastest, ...zones) : fastest;
}

/**
 * Tổng thời gian ước tính (phút) của các giai đoạn: mỗi giai đoạn = thời gian ước tính của kịch bản (contract.40, Duy 07/12).
 * Kịch bản chưa tải xong thì chưa tính.
 */
export function estimatedTotal(
  stages: readonly ExerciseStageInput[],
  scenarios: ReadonlyMap<string, Pick<Scenario, 'estimatedMinutes'>>,
): number {
  return stages.reduce((sum, s) => sum + (scenarios.get(s.scenarioId)?.estimatedMinutes ?? 0), 0);
}

export function validateEnvironment(
  draft: Draft,
  scoring: ScoringSettings | undefined,
  speedCap: number,
  minTotal = 0,
): Errors {
  const e: Errors = {};
  const time = scoring?.timeLimitMin;
  if (
    !Number.isInteger(draft.timeLimitMin) ||
    draft.timeLimitMin < (time?.min ?? 1) ||
    draft.timeLimitMin > (time?.max ?? 120)
  )
    e['timeLimitMin'] =
      `Giới hạn thời gian phải từ ${time?.min ?? 1} đến ${time?.max ?? 120} phút, theo quy tắc chấm điểm.`; // MSG-64
  // cùng câu Backend trả (422 OUT_OF_RANGE): thời gian cả bài không nhỏ hơn tổng thời gian ước tính các giai đoạn
  else if (draft.timeLimitMin < minTotal)
    e['timeLimitMin'] = `Không nhỏ hơn tổng thời gian ước tính các giai đoạn (${minTotal} phút).`;
  const pass = scoring?.passThreshold;
  if (
    !Number.isInteger(draft.passThreshold) ||
    draft.passThreshold < (pass?.min ?? 0) ||
    draft.passThreshold > (pass?.max ?? 100)
  )
    e['passThreshold'] =
      `Ngưỡng đạt phải từ ${pass?.min ?? 0} đến ${pass?.max ?? 100} điểm, theo quy tắc chấm điểm.`; // MSG-64
  if (!(draft.speedLimitKmh >= 1)) e['speedLimitKmh'] = 'Giới hạn tốc độ phải từ 1 km/h.';
  else if (draft.speedLimitKmh > speedCap)
    e['speedLimitKmh'] = `Giới hạn tốc độ không được vượt quá ${speedCap} km/h đặt cho vùng này.`; // MSG-54
  return e;
}

export function validateRules(draft: Draft, scoring: ScoringSettings | undefined): Errors {
  const e: Errors = {};
  const weight = stageWeightRange(scoring);
  draft.stages.forEach((s, i) => {
    if (s.weight != null && (!Number.isInteger(s.weight) || s.weight < weight.min || s.weight > weight.max))
      e[`stages.${i}.weight`] = `Trọng số phải là số nguyên từ ${weight.min} đến ${weight.max}.`; // MSG-07
    s.rules.forEach((r, j) => {
      const at = `stages.${i}.rules.${j}`;
      if (r.kind === 'MISTAKE' && !r.mistakeType) e[`${at}.mistakeType`] = REQUIRED('Loại lỗi');
      if (!r.triggerEvent.trim()) e[`${at}.triggerEvent`] = REQUIRED('Sự kiện kích hoạt');
      if (!r.feedbackMessage.trim()) e[`${at}.feedbackMessage`] = REQUIRED('Lời nhắc');
      if (!r.source.trim()) e[`${at}.source`] = REQUIRED('Nguồn');
      const range = penaltyRange(scoring, r.mistakeType);
      if (!Number.isInteger(r.penalty) || r.penalty < range.min || r.penalty > range.max)
        e[`${at}.penalty`] = `Điểm trừ phải từ ${range.min} đến ${range.max}, theo quy tắc chấm điểm.`; // MSG-64
    });
    s.completionConditions.forEach((c, j) => {
      if (!c.feedbackWhenMissed.trim())
        e[`stages.${i}.completionConditions.${j}.feedbackWhenMissed`] = REQUIRED('Lời nhắc');
    });
    // cùng BR-23 với máy chủ (ExerciseService.Completeness) — bài tạo qua API có thể thiếu các mục này (QA 03/12)
    if (s.completionConditions.length === 0)
      e[`stages.${i}.completionConditions`] = 'Cần ít nhất một điều kiện hoàn thành.';
    if (s.requiredStepOrders.length === 0)
      e[`stages.${i}.requiredStepOrders`] = 'Cần ít nhất một bước bắt buộc.';
    if (s.rules.length === 0) e[`stages.${i}.rules`] = 'Cần ít nhất một quy tắc chấm.';
    else if (!s.rules.some((r) => r.mistakeType === COLLISION))
      e[`stages.${i}.rules`] = 'Thiếu quy tắc va chạm tàu bay / người (BR-16).';
  });
  return e;
}

/** Chỗ sửa một lỗi trên trang soạn bài (bố cục A): tab Thông tin, ô số liệu trên đầu, hoặc bảng chỉnh của một giai đoạn. */
export type FieldTarget =
  | { kind: 'info' }
  | { kind: 'env'; field: EnvField }
  | {
      kind: 'stage';
      stage: number;
      section: 'start' | 'route' | 'steps' | 'fault' | 'weather' | 'rules' | 'completion';
      anchor?: string;
    }
  | { kind: 'stages' };

export type EnvField = 'timeLimitMin' | 'passThreshold' | 'speedLimitKmh' | 'timeOfDay';

/** Đổi đường dẫn field lỗi (của Portal hoặc Backend, vd. `stages[1].rules[0].penalty`) thành chỗ cần mở để sửa. */
export function locateField(path: string): FieldTarget {
  const p = path.replace(/\[(\d+)\]/g, '.$1');
  if (/^(name|learningObjective|referenceProcedure|vehicleId)/.test(p)) return { kind: 'info' };
  const env = /^(timeOfDay|timeLimitMin|speedLimitKmh|passThreshold)/.exec(p)?.[1];
  if (env) return { kind: 'env', field: env as EnvField };
  const m = /^stages\.(\d+)\.?(.*)$/.exec(p);
  if (!m) return { kind: 'stages' };
  const stage = Number(m[1]);
  const rest = m[2] ?? '';
  const rule = /^rules\.(\d+)/.exec(rest);
  if (rule) return { kind: 'stage', stage, section: 'rules', anchor: `stages.${stage}.rules.${rule[1]}-row` };
  if (rest.startsWith('completionConditions')) return { kind: 'stage', stage, section: 'completion' };
  if (rest.startsWith('fault')) return { kind: 'stage', stage, section: 'fault' };
  if (/^(startWeather|weatherChange)/.test(rest)) return { kind: 'stage', stage, section: 'weather' };
  if (rest.startsWith('requiredStep')) return { kind: 'stage', stage, section: 'steps' };
  if (/^(routeCode|endPoint)/.test(rest)) return { kind: 'stage', stage, section: 'route' };
  return { kind: 'stage', stage, section: 'start' };
}

/** Nhãn ngắn cho chỗ có lỗi, dùng ở danh sách vấn đề. */
export function targetLabel(t: FieldTarget, stageNumbers: readonly number[]): string {
  if (t.kind === 'info') return 'Thông tin';
  if (t.kind === 'env') return 'Môi trường';
  if (t.kind === 'stages') return 'Giai đoạn';
  const n = stageNumbers[t.stage] ?? t.stage + 1;
  const part = t.section === 'rules' ? 'quy tắc' : t.section === 'completion' ? 'hoàn thành' : 'thiết lập';
  return `Giai đoạn ${n} · ${part}`;
}
