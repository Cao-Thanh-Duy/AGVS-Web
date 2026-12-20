import { ChevronDown, ListChecks, Lock, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import type { Scenario } from '@/features/scenarios';
import {
  MISTAKE_LABELS,
  type MistakeType,
  severityOf,
  type ScoringSettings,
  type WeatherPreset,
} from '@/features/simulation-settings';
import { FormField } from '@/shared/components/FormField';
import { RoundCheck } from '@/shared/components/RoundCheck';
import { cn } from '@/shared/utils/cn';

import {
  CONDITION_LABELS,
  DETECTION_LABELS,
  SEVERITY_LABELS,
  type CompletionCondition,
  type EvaluationRule,
  type ExerciseStageInput,
  type TimeOfDay,
} from '../types';
import {
  allowedRuleKeys,
  CONDITION_FEEDBACK,
  normalizeConditions,
  isCollisionRule,
  isDarkOrWet,
  isRequiredRule,
  penaltyRange,
  weightedPenalty,
  ruleFromOption,
  ruleOptionsFor,
  type Errors,
} from '../utils/draft';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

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

const DETECTIONS = Object.keys(DETECTION_LABELS) as EvaluationRule['detectionMethod'][];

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
  const dangerousOf = (type: string | null | undefined) =>
    !!scoring?.rules.find((x) => x.mistakeType === type)?.critical;
  // mức độ không chọn tay: luôn suy lại từ điểm trừ + loại lỗi (contract.21), Backend cũng tự đặt khi lưu
  const setRule = (j: number, patch: Partial<EvaluationRule>) =>
    onChange({
      ...stage,
      rules: stage.rules.map((r, k) => {
        if (k !== j) return r;
        const next = { ...r, ...patch };
        return next.kind === 'MISTAKE'
          ? {
              ...next,
              severity: severityOf(
                weightedPenalty(scoring, next.mistakeType, next.penalty),
                dangerousOf(next.mistakeType),
              ),
            }
          : next;
      }),
    });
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
        Loại lỗi theo kịch bản {scenarioDisplayCode(scenario?.code) ?? ''}. Bấm mũi tên để sửa cách phát hiện,
        ngưỡng, lời nhắc.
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
              {(() => {
                // hội đồng 12/12: mức độ theo điểm trừ thật (đã nhân hệ số nhóm lỗi), như Backend chấm
                const real =
                  readOnly && r.weightedPenalty != null
                    ? r.weightedPenalty
                    : weightedPenalty(scoring, r.mistakeType, r.penalty);
                const sev = severityOf(real, dangerousOf(r.mistakeType));
                return (
                  <span
                    title="Mức độ tự theo điểm trừ: 0–5 Nhẹ, 6–10 Nặng, 11–30 Rất nặng, từ 31 Nghiêm trọng; Nguy hiểm đánh rớt bài."
                    aria-label={`Mức độ: ${SEVERITY_LABELS[sev]}`}
                    className={cn(
                      'inline-flex h-9 w-28 flex-none items-center justify-center rounded-xl px-2 text-xs font-semibold',
                      sev === 'CRITICAL'
                        ? 'bg-destructive/12 text-destructive'
                        : sev === 'SERIOUS' || sev === 'SEVERE'
                          ? 'bg-brand/12 text-brand'
                          : 'bg-secondary text-muted-foreground',
                    )}
                  >
                    {SEVERITY_LABELS[sev]}
                  </span>
                );
              })()}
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
                {Number.isFinite(r.penalty) &&
                r.kind === 'MISTAKE' &&
                weightedPenalty(scoring, r.mistakeType, r.penalty) !== r.penalty &&
                !readOnly ? (
                  <span
                    title="Đã nhân hệ số nhóm lỗi do Training Manager đặt"
                    className="font-medium text-foreground"
                  >
                    → thật −{weightedPenalty(scoring, r.mistakeType, r.penalty)}
                  </span>
                ) : readOnly && r.weightedPenalty != null && r.weightedPenalty !== r.penalty ? (
                  <span
                    title="Đã nhân hệ số nhóm lỗi của phiên bản bài"
                    className="font-medium text-foreground"
                  >
                    → thật −{r.weightedPenalty}
                  </span>
                ) : null}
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
                  hint="Mục giáo trình hoặc “Đề xuất của nhóm”."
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

/** Tab Hoàn thành của bảng chỉnh giai đoạn: làm xong mọi bước (luôn có) + 2 điều kiện bật / tắt (Duy 14/12). */
export function StageCompletion({ index: i, stage, errors, readOnly, onChange }: StageCompletionProps) {
  const conds = normalizeConditions(stage.completionConditions);
  const find = (type: CompletionCondition['type']) => conds.find((c) => c.type === type);
  // lỗi theo vị trí trong danh sách đang lưu (bài cũ có thể chưa theo thứ tự đã chuẩn hoá)
  const errorOf = (type: CompletionCondition['type']) => {
    const j = stage.completionConditions.findIndex((c) =>
      type === 'STEP_SEQUENCE'
        ? !['SAFETY_CONDITION', 'WITHIN_TIME_LIMIT'].includes(c.type)
        : c.type === type,
    );
    return j < 0 ? undefined : errors[`stages.${i}.completionConditions.${j}.feedbackWhenMissed`];
  };
  const write = (list: CompletionCondition[]) =>
    onChange({ ...stage, completionConditions: normalizeConditions(list) });
  const setFeedback = (type: CompletionCondition['type'], text: string) =>
    write(conds.map((c) => (c.type === type ? { ...c, feedbackWhenMissed: text } : c)));
  const toggle = (type: CompletionCondition['type'], on: boolean, feedback: string) =>
    write(on ? [...conds, { type, feedbackWhenMissed: feedback }] : conds.filter((c) => c.type !== type));

  const steps = find('STEP_SEQUENCE');
  const optional = [
    {
      type: 'SAFETY_CONDITION' as const,
      title: 'Dừng hẳn, gài phanh tay khi kết thúc',
      hint: 'Kết thúc giai đoạn mà xe còn chạy hoặc chưa gài phanh tay thì giai đoạn không đạt.',
      feedback: CONDITION_FEEDBACK.safeStop,
    },
    {
      type: 'WITHIN_TIME_LIMIT' as const,
      title: 'Không quá thời gian cả bài',
      hint: 'Xong giai đoạn khi đã quá "Thời gian cả bài" thì giai đoạn không đạt.',
      feedback: CONDITION_FEEDBACK.time,
    },
  ];

  return (
    <fieldset disabled={readOnly} className="grid min-w-0 gap-3 p-1">
      <div className="grid gap-3 rounded-2xl border border-border bg-card p-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid size-8 flex-none place-items-center rounded-full bg-primary text-primary-foreground">
            <ListChecks className="size-4" aria-hidden />
          </span>
          <div className="grid gap-0.5">
            <p className="text-sm font-medium">{CONDITION_LABELS.STEP_SEQUENCE}</p>
            <p className="text-xs text-muted-foreground">
              Luôn có: giai đoạn chỉ đạt khi người học làm xong các bước bắt buộc của kịch bản theo đúng thứ
              tự.
            </p>
          </div>
        </div>
        <FormField
          id={`stage-${i}-cond-steps-msg`}
          label="Lời nhắc khi chưa đạt"
          error={errorOf('STEP_SEQUENCE')}
        >
          <Input
            value={steps?.feedbackWhenMissed ?? ''}
            onChange={(e) => setFeedback('STEP_SEQUENCE', e.target.value)}
          />
        </FormField>
      </div>

      <p className="px-1 pt-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        Điều kiện thêm
      </p>
      {optional.map((o) => {
        const cond = find(o.type);
        const checkId = `stage-${i}-cond-${o.type}`;
        return (
          <div
            key={o.type}
            className={cn(
              'grid gap-3 rounded-2xl border p-3 transition-colors',
              cond ? 'border-border bg-card' : 'border-dashed border-border bg-transparent',
            )}
          >
            <label htmlFor={checkId} className="flex cursor-pointer items-start gap-3">
              <RoundCheck
                id={checkId}
                className="mt-0.5"
                checked={!!cond}
                onChange={(e) => toggle(o.type, e.target.checked, o.feedback)}
              />
              <span className="grid gap-0.5">
                <span className="text-sm font-medium">{o.title}</span>
                <span className="text-xs text-muted-foreground">{o.hint}</span>
              </span>
            </label>
            {cond ? (
              <FormField id={`${checkId}-msg`} label="Lời nhắc khi chưa đạt" error={errorOf(o.type)}>
                <Input
                  value={cond.feedbackWhenMissed}
                  onChange={(e) => setFeedback(o.type, e.target.value)}
                />
              </FormField>
            ) : null}
          </div>
        );
      })}
    </fieldset>
  );
}
