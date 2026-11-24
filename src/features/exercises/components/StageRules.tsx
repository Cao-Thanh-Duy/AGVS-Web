import { ChevronDown, Lock, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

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
import { cn } from '@/shared/utils/cn';

import {
  CONDITION_LABELS,
  DETECTION_LABELS,
  SEVERITY_LABELS,
  type CompletionCondition,
  type EvaluationRule,
  type ExerciseStageInput,
  type Severity,
  type TimeOfDay,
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
  type Errors,
} from '../utils/draft';

import { NumberField } from './NumberField';

interface StageRulesProps {
  index: number;
  stage: ExerciseStageInput;
  scenario: Scenario | undefined;
  presets: readonly WeatherPreset[];
  scoring: ScoringSettings | undefined;
  timeOfDay: TimeOfDay;
  speedLimitKmh: number;
  errors: Errors;
  readOnly: boolean;
  onChange: (stage: ExerciseStageInput) => void;
}

const SEVERITIES = Object.keys(SEVERITY_LABELS) as Severity[];
const DETECTIONS = Object.keys(DETECTION_LABELS) as EvaluationRule['detectionMethod'][];
const CONDITIONS = Object.keys(CONDITION_LABELS) as CompletionCondition['type'][];

/**
 * Tab Quy tắc của bảng chỉnh giai đoạn (W-08, bố cục A): mỗi quy tắc một dòng (loại lỗi, mức độ, điểm trừ), bấm mũi tên mới
 * bung phần chi tiết. Loại lỗi chỉ trong danh sách của kịch bản (BE-RULES), điểm trừ trong khoảng score_rules (BR-24).
 */
export function StageRules({
  index: i,
  stage,
  scenario,
  presets,
  scoring,
  timeOfDay,
  speedLimitKmh,
  errors,
  readOnly,
  onChange,
}: StageRulesProps) {
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  const darkOrWet = isDarkOrWet(timeOfDay, stage, presets);
  const allowed = allowedRuleKeys(scenario, darkOrWet, stage.fault != null);
  const present = new Set(stage.rules.map((r) => r.mistakeType));
  const addable = ruleOptionsFor(scenario, darkOrWet, stage.fault != null).filter(
    (o) => !present.has(o.ruleKey),
  );
  const setRule = (j: number, patch: Partial<EvaluationRule>) =>
    onChange({ ...stage, rules: stage.rules.map((r, k) => (k === j ? { ...r, ...patch } : r)) });
  const toggle = (j: number) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(j)) next.delete(j);
      else next.add(j);
      return next;
    });

  return (
    <fieldset disabled={readOnly} className="@container grid min-w-0 gap-2 p-1">
      <p className="text-xs text-muted-foreground">
        Loại lỗi theo kịch bản {scenario?.code ?? ''}. Bấm mũi tên để sửa cách phát hiện, ngưỡng, lời nhắc.
      </p>
      {stage.rules.map((r, j) => {
        const at = `stages.${i}.rules.${j}`;
        const locked = isCollisionRule(r);
        const required = isRequiredRule(scenario, r.mistakeType);
        const outOfScope = r.mistakeType != null && !allowed.has(r.mistakeType);
        const range = penaltyRange(scoring, r.mistakeType);
        const detailError = ['triggerEvent', 'source', 'feedbackMessage'].some((f) => errors[`${at}.${f}`]);
        // chỉ xem thì bung sẵn (nút trong fieldset disabled không bấm được)
        const expanded = open.has(j) || detailError || readOnly;
        const rowError = errors[`${at}.mistakeType`] ?? errors[`${at}.penalty`];
        return (
          <div
            key={j}
            id={`${at}-row`}
            role="group"
            aria-label={`Quy tắc ${j + 1}`}
            className={cn(
              'grid gap-2 rounded-2xl border bg-card p-2',
              outOfScope || rowError || detailError ? 'border-destructive/60' : 'border-border',
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              {/* NativeSelect rộng 100 % khung bọc: khung bọc quyết định cỡ trong hàng */}
              <div className="min-w-0 flex-1 basis-48">
                <NativeSelect
                  aria-label="Loại lỗi"
                  value={r.mistakeType ?? ''}
                  disabled={locked || required}
                  className="h-9"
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
              </div>
              <div className="w-36 flex-none">
                <NativeSelect
                  aria-label="Mức độ"
                  value={r.severity}
                  disabled={locked}
                  className="h-9"
                  onChange={(e) => setRule(j, { severity: e.target.value as Severity })}
                >
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {SEVERITY_LABELS[s]}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                −
                <NumberField
                  id={`${at}-penalty`}
                  value={r.penalty}
                  onChange={(v) => setRule(j, { penalty: v ?? Number.NaN })}
                  className="h-9 w-16 text-center"
                  aria-label={`Điểm trừ (${range.min} – ${range.max})`}
                />
                điểm
              </label>
              {locked || required ? (
                <span
                  className="inline-flex size-9 items-center justify-center text-muted-foreground"
                  title={locked ? 'Va chạm tàu bay / người luôn nghiêm trọng.' : 'Bắt buộc theo kịch bản.'}
                >
                  <Lock className="size-4" aria-label={locked ? 'Khoá' : 'Bắt buộc theo kịch bản'} />
                </span>
              ) : readOnly ? null : (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9"
                  onClick={() => onChange({ ...stage, rules: stage.rules.filter((_, k) => k !== j) })}
                  aria-label={`Xoá quy tắc ${j + 1}`}
                >
                  <Trash2 aria-hidden />
                </Button>
              )}
              {readOnly ? null : (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9"
                  aria-expanded={expanded}
                  aria-label={expanded ? 'Thu gọn chi tiết' : 'Xem chi tiết'}
                  onClick={() => toggle(j)}
                >
                  <ChevronDown className={cn('transition-transform', expanded && 'rotate-180')} aria-hidden />
                </Button>
              )}
            </div>
            {outOfScope ? (
              <p className="px-1 text-xs text-destructive">
                Không áp dụng cho giai đoạn này — sẽ bỏ khi lưu.
              </p>
            ) : null}
            {rowError ? <p className="px-1 text-xs text-destructive">{rowError}</p> : null}
            {expanded ? (
              <div className="grid gap-3 border-t border-border px-1 pt-3 @md:grid-cols-2">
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
                <FormField id={`${at}-event`} label="Sự kiện kích hoạt" error={errors[`${at}.triggerEvent`]}>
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
                  className="@md:col-span-2"
                >
                  <Input
                    value={r.feedbackMessage}
                    onChange={(e) => setRule(j, { feedbackMessage: e.target.value })}
                  />
                </FormField>
              </div>
            ) : null}
          </div>
        );
      })}
      {readOnly ? null : addable.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Plus aria-hidden className="size-4 text-muted-foreground" />
          <NativeSelect
            aria-label={`Thêm quy tắc cho giai đoạn ${stage.stageNumber}`}
            value=""
            className="h-9 w-auto"
            onChange={(e) => {
              const option = addable.find((o) => o.ruleKey === e.target.value);
              if (option)
                onChange({
                  ...stage,
                  rules: [...stage.rules, ruleFromOption(option, scoring, speedLimitKmh)],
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
        <p className="pt-1 text-xs text-muted-foreground">Đã có mọi quy tắc kịch bản này chấm được.</p>
      )}
    </fieldset>
  );
}

interface StageCompletionProps {
  index: number;
  stage: ExerciseStageInput;
  errors: Errors;
  readOnly: boolean;
  onChange: (stage: ExerciseStageInput) => void;
}

/** Tab Hoàn thành của bảng chỉnh giai đoạn: điều kiện để giai đoạn kết thúc đạt. */
export function StageCompletion({ index: i, stage, errors, readOnly, onChange }: StageCompletionProps) {
  const setCond = (j: number, patch: Partial<CompletionCondition>) =>
    onChange({
      ...stage,
      completionConditions: stage.completionConditions.map((c, k) => (k === j ? { ...c, ...patch } : c)),
    });
  return (
    <fieldset disabled={readOnly} className="@container grid min-w-0 gap-2 p-1">
      {stage.completionConditions.length === 0 ? (
        <p className="rounded-2xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          Chưa có điều kiện, giai đoạn sẽ không kết thúc được.
        </p>
      ) : null}
      {stage.completionConditions.map((c, j) => (
        <div
          key={j}
          role="group"
          aria-label={`Điều kiện ${j + 1}`}
          className="grid gap-3 rounded-2xl border border-border bg-card p-3 @md:grid-cols-[13rem_minmax(0,1fr)_auto]"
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
                  onChange({
                    ...stage,
                    completionConditions: stage.completionConditions.filter((_, k) => k !== j),
                  })
                }
                aria-label={`Xoá điều kiện ${j + 1}`}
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
              onChange({
                ...stage,
                completionConditions: [...stage.completionConditions, defaultCondition()],
              })
            }
          >
            <Plus aria-hidden /> Thêm điều kiện
          </Button>
        </div>
      )}
    </fieldset>
  );
}
