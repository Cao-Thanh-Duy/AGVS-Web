import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import type { Scenario } from '@/features/scenarios';
import {
  MISTAKE_LABELS,
  type MistakeType,
  type ScoringSettings,
  type WeatherPreset,
} from '@/features/simulation-settings';
import { FormField } from '@/shared/components/FormField';

import {
  CONDITION_LABELS,
  DETECTION_LABELS,
  SEVERITY_LABELS,
  type CompletionCondition,
  type EvaluationRule,
  type ExerciseStageInput,
  type Severity,
} from '../types';
import {
  allowedRuleKeys,
  defaultCondition,
  isCollisionRule,
  isDarkOrWet,
  isRequiredRule,
  penaltyRange,
  ruleFromOption,
  ruleOptionsFor,
  type Draft,
  type Errors,
} from '../utils/draft';

import { NumberField } from './NumberField';

interface RulesStepProps {
  draft: Draft;
  presets: readonly WeatherPreset[];
  scenarios: ReadonlyMap<string, Scenario>;
  scoring: ScoringSettings | undefined;
  errors: Errors;
  readOnly: boolean;
  onStagesChange: (stages: ExerciseStageInput[]) => void;
}

const SEVERITIES = Object.keys(SEVERITY_LABELS) as Severity[];
const DETECTIONS = Object.keys(DETECTION_LABELS) as EvaluationRule['detectionMethod'][];
const CONDITIONS = Object.keys(CONDITION_LABELS) as CompletionCondition['type'][];

/** W-08 bước 4: quy tắc chấm điểm và điều kiện hoàn thành của từng giai đoạn (SRS 3.6.2). Điểm trừ nằm trong khoảng của score_rules (BR-24). */
export function RulesStep({
  draft,
  presets,
  scenarios,
  scoring,
  errors,
  readOnly,
  onStagesChange,
}: RulesStepProps) {
  const { stages } = draft;
  const patchStage = (i: number, patch: Partial<ExerciseStageInput>) =>
    onStagesChange(stages.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  return (
    <div className="grid min-w-0 gap-6">
      {stages.map((stage, i) => {
        const scenario = scenarios.get(stage.scenarioId);
        // BE-RULES: chỉ chọn được loại lỗi mà bài học của kịch bản thật sự ghi; quy tắc bắt buộc không đổi loại, không xoá
        const darkOrWet = isDarkOrWet(draft.timeOfDay, stage, presets);
        const allowed = allowedRuleKeys(scenario, darkOrWet, stage.fault != null);
        const present = new Set(stage.rules.map((r) => r.mistakeType));
        const addable = ruleOptionsFor(scenario, darkOrWet, stage.fault != null).filter(
          (o) => !present.has(o.ruleKey),
        );
        const setRule = (j: number, patch: Partial<EvaluationRule>) =>
          patchStage(i, { rules: stage.rules.map((r, k) => (k === j ? { ...r, ...patch } : r)) });
        const setCond = (j: number, patch: Partial<CompletionCondition>) =>
          patchStage(i, {
            completionConditions: stage.completionConditions.map((c, k) =>
              k === j ? { ...c, ...patch } : c,
            ),
          });
        return (
          <section
            key={i}
            id={`rules-stage-${i}`}
            aria-label={`Quy tắc giai đoạn ${stage.stageNumber}`}
            className="grid min-w-0 gap-4 rounded-lg border border-border p-4"
          >
            <h3 className="font-medium">
              Giai đoạn {stage.stageNumber}
              {scenario ? (
                <span className="font-mono text-sm text-muted-foreground"> · {scenario.code}</span>
              ) : null}
            </h3>
            <fieldset disabled={readOnly} className="grid min-w-0 gap-4">
              <p className="text-sm font-medium">Quy tắc chấm điểm</p>
              {stage.rules.map((r, j) => {
                const at = `stages.${i}.rules.${j}`;
                const locked = isCollisionRule(r);
                const required = isRequiredRule(scenario, r.mistakeType);
                const outOfScope = r.mistakeType != null && !allowed.has(r.mistakeType);
                const range = penaltyRange(scoring, r.mistakeType);
                return (
                  <div
                    key={j}
                    className="grid gap-3 rounded-md bg-muted/40 p-3 sm:grid-cols-2 lg:grid-cols-4"
                    role="group"
                    aria-label={`Quy tắc ${j + 1}`}
                  >
                    <FormField
                      id={`${at}-type`}
                      label="Loại lỗi"
                      error={
                        errors[`${at}.mistakeType`] ??
                        (outOfScope ? 'Không áp dụng cho giai đoạn này — sẽ bỏ khi lưu.' : undefined)
                      }
                      hint={required && !locked ? 'Bắt buộc theo kịch bản.' : undefined}
                    >
                      <NativeSelect
                        value={r.mistakeType ?? ''}
                        disabled={locked || required}
                        onChange={(e) =>
                          setRule(j, { mistakeType: (e.target.value || null) as MistakeType | null })
                        }
                      >
                        <option value="">Chọn loại lỗi…</option>
                        {(Object.keys(MISTAKE_LABELS) as MistakeType[])
                          .filter((m) => m === r.mistakeType || (allowed.has(m) && !present.has(m)))
                          .map((m) => (
                            <option key={m} value={m}>
                              {MISTAKE_LABELS[m]}
                            </option>
                          ))}
                      </NativeSelect>
                    </FormField>
                    <FormField
                      id={`${at}-sev`}
                      label="Mức độ"
                      hint={locked ? 'Va chạm tàu bay luôn nghiêm trọng.' : undefined}
                    >
                      <NativeSelect
                        value={r.severity}
                        disabled={locked}
                        onChange={(e) => setRule(j, { severity: e.target.value as Severity })}
                      >
                        {SEVERITIES.map((s) => (
                          <option key={s} value={s}>
                            {SEVERITY_LABELS[s]}
                          </option>
                        ))}
                      </NativeSelect>
                    </FormField>
                    <FormField
                      id={`${at}-penalty`}
                      label="Điểm trừ"
                      error={errors[`${at}.penalty`]}
                      hint={`Từ ${range.min} đến ${range.max}.`}
                    >
                      <NumberField
                        id={`${at}-penalty`}
                        value={r.penalty}
                        onChange={(v) => setRule(j, { penalty: v ?? Number.NaN })}
                      />
                    </FormField>
                    <FormField id={`${at}-detect`} label="Cách phát hiện">
                      <NativeSelect
                        value={r.detectionMethod}
                        onChange={(e) =>
                          setRule(j, { detectionMethod: e.target.value as EvaluationRule['detectionMethod'] })
                        }
                      >
                        {DETECTIONS.map((d) => (
                          <option key={d} value={d}>
                            {DETECTION_LABELS[d]}
                          </option>
                        ))}
                      </NativeSelect>
                    </FormField>
                    <FormField
                      id={`${at}-event`}
                      label="Sự kiện kích hoạt"
                      error={errors[`${at}.triggerEvent`]}
                    >
                      <Input
                        value={r.triggerEvent}
                        onChange={(e) => setRule(j, { triggerEvent: e.target.value })}
                        className="font-mono"
                      />
                    </FormField>
                    {r.detectionMethod === 'THRESHOLD' || r.detectionMethod === 'DURATION' ? (
                      <FormField
                        id={`${at}-threshold`}
                        label={r.detectionMethod === 'THRESHOLD' ? 'Ngưỡng' : 'Số giây'}
                      >
                        <NumberField
                          id={`${at}-threshold`}
                          value={r.detectionMethod === 'THRESHOLD' ? r.thresholdValue : r.durationSec}
                          onChange={(v) =>
                            setRule(
                              j,
                              r.detectionMethod === 'THRESHOLD' ? { thresholdValue: v } : { durationSec: v },
                            )
                          }
                        />
                      </FormField>
                    ) : null}
                    <FormField
                      id={`${at}-source`}
                      label="Nguồn"
                      error={errors[`${at}.source`]}
                      hint="Mục giáo trình hoặc “prototype value”."
                    >
                      <Input value={r.source} onChange={(e) => setRule(j, { source: e.target.value })} />
                    </FormField>
                    <FormField
                      id={`${at}-msg`}
                      label="Lời nhắc khi mắc lỗi"
                      error={errors[`${at}.feedbackMessage`]}
                      className="sm:col-span-2"
                    >
                      <Input
                        value={r.feedbackMessage}
                        onChange={(e) => setRule(j, { feedbackMessage: e.target.value })}
                      />
                    </FormField>
                    {locked || required || readOnly ? null : (
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => patchStage(i, { rules: stage.rules.filter((_, k) => k !== j) })}
                          aria-label={`Xoá quy tắc ${j + 1} của giai đoạn ${stage.stageNumber}`}
                        >
                          <Trash2 aria-hidden /> Xoá quy tắc
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
              {readOnly ? null : addable.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Plus aria-hidden className="size-4 text-muted-foreground" />
                  <NativeSelect
                    aria-label={`Thêm quy tắc cho giai đoạn ${stage.stageNumber}`}
                    value=""
                    className="w-auto"
                    onChange={(e) => {
                      const option = addable.find((o) => o.ruleKey === e.target.value);
                      if (option)
                        patchStage(i, {
                          rules: [...stage.rules, ruleFromOption(option, scoring, draft.speedLimitKmh)],
                        });
                    }}
                  >
                    <option value="">Thêm quy tắc…</option>
                    {addable.map((o) => (
                      <option key={o.ruleKey} value={o.ruleKey}>
                        {MISTAKE_LABELS[o.ruleKey]}
                        {o.condition === 'NIGHT_OR_WEATHER'
                          ? ' (đêm / mưa / sương)'
                          : o.condition === 'FAULT'
                            ? ' (có sự cố)'
                            : ''}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Đã có mọi quy tắc kịch bản này chấm được.</p>
              )}

              <p className="mt-2 text-sm font-medium">Điều kiện hoàn thành</p>
              {stage.completionConditions.map((c, j) => (
                <div
                  key={j}
                  className="grid gap-3 rounded-md bg-muted/40 p-3 sm:grid-cols-[14rem_minmax(0,1fr)_auto]"
                  role="group"
                  aria-label={`Điều kiện ${j + 1}`}
                >
                  <FormField id={`stage-${i}-cond-${j}-type`} label="Loại">
                    <NativeSelect
                      value={c.type}
                      onChange={(e) => setCond(j, { type: e.target.value as CompletionCondition['type'] })}
                    >
                      {CONDITIONS.map((t) => (
                        <option key={t} value={t}>
                          {CONDITION_LABELS[t]}
                        </option>
                      ))}
                    </NativeSelect>
                  </FormField>
                  <FormField
                    id={`stage-${i}-cond-${j}-msg`}
                    label="Lời nhắc khi chưa đạt"
                    error={errors[`stages.${i}.completionConditions.${j}.feedbackWhenMissed`]}
                  >
                    <Input
                      value={c.feedbackWhenMissed}
                      onChange={(e) => setCond(j, { feedbackWhenMissed: e.target.value })}
                    />
                  </FormField>
                  {readOnly || stage.completionConditions.length <= 1 ? null : (
                    <div className="flex items-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() =>
                          patchStage(i, {
                            completionConditions: stage.completionConditions.filter((_, k) => k !== j),
                          })
                        }
                        aria-label={`Xoá điều kiện ${j + 1} của giai đoạn ${stage.stageNumber}`}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              {readOnly ? null : (
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      patchStage(i, {
                        completionConditions: [...stage.completionConditions, defaultCondition()],
                      })
                    }
                  >
                    <Plus aria-hidden /> Thêm điều kiện
                  </Button>
                </div>
              )}
            </fieldset>
          </section>
        );
      })}
    </div>
  );
}
