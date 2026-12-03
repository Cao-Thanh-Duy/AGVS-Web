import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, LoaderCircle, RotateCcw, Undo2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useFieldArray, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  useScenario,
  useScenarios,
  useUpdateRulePenalties,
  type Scenario,
  type ScenarioRuleOption,
} from '@/features/scenarios';
import { useVehicles } from '@/features/vehicles';
import { FilterPills } from '@/shared/components/FilterPills';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';

import { useScoreRules } from '../api/settingsApi';
import { MISTAKE_LABELS, SEVERITY_LABELS, severityOf, type ScoringSettings } from '../types';
import { compareScenarioCodes, compareVehicleCodes, scenarioDisplayCode } from '@/shared/utils/scenarioCode';

const LOCKED = 'COLLISION_CRITICAL';

/** Khi nào loại lỗi có trong stage của kịch bản (BE-RULES). */
function appliesWhen(o: ScenarioRuleOption) {
  if (o.requirement === 'REQUIRED') return 'Bắt buộc';
  if (o.requirement === 'OPTIONAL') return 'Tuỳ chọn';
  return o.condition === 'FAULT' ? 'Khi có sự cố' : 'Khi đêm, mưa, sương';
}

type Range = { min: number; max: number; fallback: number };
const rangeOf = (scoring: ScoringSettings, key: string): Range => {
  const r = scoring.rules.find((x) => x.mistakeType === key);
  return { min: r?.minPenalty ?? 0, max: r?.maxPenalty ?? 100, fallback: r?.defaultPenalty ?? 10 };
};

/**
 * W-06 tab Điểm trừ theo kịch bản (BE-PENALTY, contract.20): mỗi kịch bản một bảng loại lỗi của nó, chỉ chỉnh điểm trừ trong khoảng
 * của tab Quy tắc chấm điểm. Bài soạn mới lấy điểm này làm mặc định; bài định sẵn dùng kịch bản lên phiên bản mới khi lưu.
 */
export function ScenarioPenaltiesTab() {
  const [params, setParams] = useSearchParams();
  const vehicles = useVehicles();
  const vehicleList = useMemo(
    () => [...(vehicles.data ?? [])].sort((a, b) => compareVehicleCodes(a.code, b.code)),
    [vehicles.data],
  );
  const vehicleId = params.get('vehicle') ?? vehicleList[0]?.id;
  const scenarios = useScenarios({ vehicleId });
  const list = useMemo(
    () => [...(scenarios.data ?? [])].sort((a, b) => compareScenarioCodes(a.code, b.code)),
    [scenarios.data],
  );
  const scenarioId = list.some((s) => s.id === params.get('scenario'))
    ? (params.get('scenario') ?? undefined)
    : list[0]?.id;
  const scenario = useScenario(scenarioId);
  const scoring = useScoreRules();

  const setParam = (patch: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (v === null) next.delete(k);
          else next.set(k, v);
        }
        return next;
      },
      { replace: true },
    );

  const failed = [vehicles, scenarios, scenario, scoring].find((q) => q.isError);
  const body = failed ? (
    <StateBox tone="error">
      {describeApiError(failed.error)}
      <Button variant="outline" size="sm" onClick={() => void failed.refetch()}>
        <RotateCcw aria-hidden /> Thử lại
      </Button>
    </StateBox>
  ) : !scenario.data || !scoring.data ? (
    <StateBox>
      <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải điểm trừ của kịch bản…
    </StateBox>
  ) : (
    // key theo kịch bản + thời điểm dữ liệu → form dựng lại khi đổi kịch bản hoặc vừa lưu
    <PenaltyForm
      key={`${scenario.data.id}-${scenario.dataUpdatedAt}`}
      scenario={scenario.data}
      scoring={scoring.data}
    />
  );

  return (
    <div className="grid gap-6">
      <p className="max-w-prose text-sm text-muted-foreground">
        Điểm trừ của từng loại lỗi trong một kịch bản, trong khoảng cho phép ở tab Quy tắc chấm điểm. Bài soạn
        mới dùng điểm này làm mặc định. Bài học và bài luyện tập định sẵn dùng kịch bản lên phiên bản mới ngay
        khi lưu; phiên bản cũ giữ nguyên cho lượt đã làm và bài đã giao.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        {vehicleList.length > 0 ? (
          <FilterPills
            label="Xe"
            options={vehicleList.map((v) => ({ value: v.id, label: v.code }))}
            value={vehicleId ?? ''}
            onChange={(v) => setParam({ vehicle: v, scenario: null })}
          />
        ) : null}
        <label className="grid min-w-0 flex-1 basis-72 gap-1.5 text-sm font-medium sm:max-w-md">
          Kịch bản
          <NativeSelect
            value={scenarioId ?? ''}
            disabled={list.length === 0}
            onChange={(e) => setParam({ scenario: e.target.value })}
          >
            {list.map((s) => (
              <option key={s.id} value={s.id}>
                {scenarioDisplayCode(s.code)} · {s.name}
                {s.status === 'RETIRED' ? ' (ngừng dùng)' : ''}
              </option>
            ))}
          </NativeSelect>
        </label>
      </div>
      {body}
    </div>
  );
}

function PenaltyForm({ scenario, scoring }: { scenario: Scenario; scoring: ScoringSettings }) {
  const update = useUpdateRulePenalties(scenario.id);
  const [formError, setFormError] = useState<string | null>(null);
  // mỗi dòng: loại lỗi của kịch bản + khoảng cho phép của tab Quy tắc chấm điểm
  const items = useMemo(
    () => scenario.ruleOptions.map((option) => ({ option, ...rangeOf(scoring, option.ruleKey) })),
    [scenario.ruleOptions, scoring],
  );
  const schema = useMemo(
    () =>
      z.object({
        rows: z.array(z.object({ ruleKey: z.string(), penalty: z.string() })).superRefine((rows, ctx) =>
          rows.forEach((r, i) => {
            const item = items[i];
            if (!item) return;
            const { min, max } = item;
            const n = Number(r.penalty);
            if (r.penalty.trim() === '')
              ctx.addIssue({ code: 'custom', path: [i, 'penalty'], message: 'Ô Điểm trừ là bắt buộc.' }); // MSG-06
            else if (!Number.isInteger(n) || n < min || n > max)
              ctx.addIssue({
                code: 'custom',
                path: [i, 'penalty'],
                message: `Điểm trừ phải là số nguyên từ ${min} đến ${max}.`, // MSG-54
              });
          }),
        ),
      }),
    [items],
  );
  type FormValues = z.infer<typeof schema>;

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      rows: items.map(({ option, fallback }) => ({
        ruleKey: option.ruleKey,
        penalty: String(option.penalty ?? fallback),
      })),
    },
  });
  const { fields } = useFieldArray({ control, name: 'rows' });
  const values = useWatch({ control, name: 'rows' });

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      await update.mutateAsync({
        // bằng mặc định hệ thống thì gửi null: kịch bản theo mặc định khi tab Quy tắc chấm điểm đổi
        penalties: items.map(({ option, fallback }, i) => {
          const n = Number(v.rows[i]?.penalty);
          return { ruleKey: option.ruleKey, penalty: n === fallback ? null : n };
        }),
        rowVersion: scenario.rowVersion,
      });
      toast.success('Đã lưu thành công.'); // MSG-09
    } catch (error) {
      for (const [field, message] of Object.entries(fieldErrors(error))) {
        setError(field.replace(/^penalties\./, 'rows.') as FieldPath<FormValues>, { message });
      }
      setFormError(describeApiError(error));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <div className="overflow-x-auto rounded-lg border border-border">
        <Table>
          <caption className="sr-only">
            Điểm trừ theo loại lỗi của kịch bản {scenarioDisplayCode(scenario.code)}
          </caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Loại lỗi</TableHead>
              <TableHead className="w-40">Áp dụng</TableHead>
              <TableHead className="w-32">Mức độ</TableHead>
              <TableHead className="w-60">Điểm trừ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map(({ option: o, min, max, fallback }, i) => {
              const name = MISTAKE_LABELS[o.ruleKey] ?? o.ruleKey;
              const locked = o.ruleKey === LOCKED;
              const current = values[i]?.penalty ?? '';
              const message = errors.rows?.[i]?.penalty?.message;
              return (
                <TableRow key={fields[i]?.id ?? o.ruleKey} className="align-top">
                  <TableCell>
                    <span className="font-medium">{name}</span>
                    <span className="block font-mono text-xs text-muted-foreground">{o.ruleKey}</span>
                  </TableCell>
                  <TableCell className="pt-3.5 text-sm">{appliesWhen(o)}</TableCell>
                  <TableCell className="pt-3.5 text-sm">
                    {/* theo điểm đang nhập (contract.21); va chạm tàu bay / người luôn Nguy hiểm */}
                    {SEVERITY_LABELS[severityOf(Number(current), locked || o.severity === 'CRITICAL')]}
                  </TableCell>
                  <TableCell>
                    {locked ? (
                      <span className="inline-flex items-center gap-2 pt-1.5 text-sm">
                        <span className="font-mono">{fallback}</span>
                        <Lock className="size-3.5 text-muted-foreground" aria-hidden />
                        <span className="text-xs text-muted-foreground">luôn trừ hết</span>
                      </span>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <Input
                            {...register(`rows.${i}.penalty`)}
                            inputMode="numeric"
                            aria-label={`Điểm trừ – ${name}`}
                            aria-invalid={message ? true : undefined}
                            aria-describedby={`penalty-${o.ruleKey}-hint`}
                            className="w-20 font-mono"
                          />
                          {current.trim() !== String(fallback) ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setValue(`rows.${i}.penalty`, String(fallback), {
                                  shouldDirty: true,
                                  shouldValidate: true,
                                })
                              }
                            >
                              <Undo2 aria-hidden /> Mặc định
                            </Button>
                          ) : null}
                        </div>
                        <p id={`penalty-${o.ruleKey}-hint`} className="mt-1 text-xs text-muted-foreground">
                          Cho phép {min} – {max} · mặc định {fallback}
                        </p>
                        {message ? (
                          <p role="alert" className="mt-1 text-xs text-destructive">
                            {message}
                          </p>
                        ) : null}
                      </>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {formError ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      ) : null}
      <div>
        <Button type="submit" disabled={update.isPending || !isDirty}>
          {update.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Lưu điểm trừ
        </Button>
      </div>
    </form>
  );
}
