import type { MistakeType, ScoringSettings, WeatherPreset } from '@/features/simulation-settings';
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

export function defaultRules(scoring: ScoringSettings | undefined, speedLimitKmh: number): EvaluationRule[] {
  return [
    {
      kind: 'MISTAKE',
      mistakeType: COLLISION,
      triggerEvent: 'AIRCRAFT_OR_PERSON_COLLISION',
      detectionMethod: 'CONTACT',
      severity: 'CRITICAL',
      penalty: penaltyRange(scoring, COLLISION).fallback,
      feedbackMessage: 'Va chạm với tàu bay hoặc người.',
      source: 'prototype value',
    },
    {
      kind: 'MISTAKE',
      mistakeType: 'OVERSPEED',
      triggerEvent: 'SPEED_ABOVE_LIMIT',
      detectionMethod: 'THRESHOLD',
      thresholdValue: speedLimitKmh,
      severity: 'MAJOR',
      penalty: penaltyRange(scoring, 'OVERSPEED').fallback,
      feedbackMessage: `Vượt quá giới hạn ${speedLimitKmh} km/h.`,
      source: 'prototype value',
    },
  ];
}

export function defaultCondition(): CompletionCondition {
  return { type: 'STEP_SEQUENCE', feedbackWhenMissed: 'Chưa hoàn thành đúng thứ tự các bước.' };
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
    rules: defaultRules(scoring, speedLimitKmh),
    completionConditions: [defaultCondition()],
  };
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
  if (!draft.referenceProcedure.trim()) e['referenceProcedure'] = REQUIRED('Quy trình tham chiếu');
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

export function validateEnvironment(
  draft: Draft,
  scoring: ScoringSettings | undefined,
  speedCap: number,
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
  draft.stages.forEach((s, i) => {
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
  });
  return e;
}

/** Bước (1 – 4) chứa field có lỗi, để nhảy về đúng bước khi Backend báo lỗi. */
export function stepOfField(path: string): 1 | 2 | 3 | 4 {
  if (/^(name|learningObjective|referenceProcedure)/.test(path)) return 1;
  if (/^(timeOfDay|timeLimitMin|speedLimitKmh|passThreshold)/.test(path)) return 3;
  if (/\.(rules|completionConditions)\./.test(path)) return 4;
  return 2;
}
