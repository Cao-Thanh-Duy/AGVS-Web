import {
  ArrowDown,
  ArrowUp,
  CloudSun,
  Flag,
  ListChecks,
  LoaderCircle,
  Route,
  Scale,
  Trash2,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import type { Scenario } from '@/features/scenarios';
import type { WeatherPreset } from '@/features/simulation-settings';
import { RoundCheck } from '@/shared/components/RoundCheck';
import { FormField } from '@/shared/components/FormField';
import { cn } from '@/shared/utils/cn';

import { ATTACHED_LABELS, FAULT_LABELS, type ExerciseStageInput, type FaultCode } from '../types';
import { branchesOf } from '../utils/continuity';
import type { Errors } from '../utils/draft';

import { TriggerFields } from './TriggerFields';
import { WeatherPicker } from './WeatherPicker';
import { scenarioDisplayCode } from '@/shared/utils/scenarioCode';

type Attached = NonNullable<ExerciseStageInput['attachedAtStart']>;
const ATTACHED = Object.keys(ATTACHED_LABELS) as Attached[];

interface StageCardProps {
  index: number;
  total: number;
  stage: ExerciseStageInput;
  /** undefined = đang tải chi tiết kịch bản. */
  scenario: Scenario | undefined;
  presets: readonly WeatherPreset[];
  errors: Errors;
  readOnly: boolean;
  onChange: (stage: ExerciseStageInput) => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
  /** Hiện trong bảng hẹp bên cạnh node map: không viền, ô nhập tối đa 2 cột. */
  compact?: boolean;
  /** Nhánh khớp nhất với giai đoạn liền kề (GĐ3) — gợi ý khi tác giả để trống nhánh. */
  suggestedBranch?: string | null;
  /** Khoảng trọng số giai đoạn do Training Manager đặt (contract.52). */
  weightRange: { default: number; min: number; max: number };
}

/** Một giai đoạn của bài: điều kiện bắt đầu, tuyến, bước bắt buộc, sự cố, thời tiết (SRS 3.6.1). Chỉnh ở đây chỉ lưu trong bài, không đổi kịch bản. */
export function StageCard({
  index,
  total,
  stage,
  scenario,
  presets,
  errors,
  readOnly,
  onChange,
  onMove,
  onRemove,
  compact = false,
  suggestedBranch,
  weightRange,
}: StageCardProps) {
  const at = `stages.${index}`;
  const id = `stage-${index}`;
  const set = (patch: Partial<ExerciseStageInput>) => onChange({ ...stage, ...patch });
  const steps = scenario?.steps ?? [];
  const usable = presets.filter((p) => p.status === 'ACTIVE');
  const withCurrent = (current: string) => {
    const missing = presets.find((p) => p.id === current && p.status !== 'ACTIVE');
    return missing ? [...usable, missing] : usable;
  };
  const routes = scenario?.routeCodes ?? [];
  const branches = branchesOf(scenario);

  return (
    <article
      aria-label={`Giai đoạn ${stage.stageNumber}`}
      className={cn('grid min-w-0 gap-5', compact ? '@container p-1' : 'rounded-lg border border-border p-4')}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Giai đoạn {stage.stageNumber}</p>
          <h3 className="font-medium">
            {scenario ? (
              <>
                <span className="font-mono text-sm">{scenarioDisplayCode(scenario.code)}</span> ·{' '}
                {scenario.name}
              </>
            ) : (
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải kịch bản…
              </span>
            )}
          </h3>
        </div>
        {readOnly ? null : (
          <div className="flex gap-1">
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() => onMove(-1)}
              disabled={index === 0}
              aria-label={`Đưa giai đoạn ${stage.stageNumber} lên trước`}
            >
              <ArrowUp aria-hidden />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() => onMove(1)}
              disabled={index === total - 1}
              aria-label={`Đưa giai đoạn ${stage.stageNumber} xuống sau`}
            >
              <ArrowDown aria-hidden />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={onRemove}
              aria-label={`Xoá giai đoạn ${stage.stageNumber}`}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        )}
      </header>

      <fieldset disabled={readOnly} className="grid min-w-0 gap-3">
        {/* hội đồng 12/12: điểm bài = trung bình có trọng số các giai đoạn; khoảng do Training Manager đặt ở W-06 */}
        <Group id={`${id}-sec-weight`} icon={Scale} title="Trọng số trong điểm bài">
          <FormField
            id={`${id}-weight`}
            label="Trọng số"
            error={errors[`${at}.weight`]}
            hint={`Từ ${weightRange.min} đến ${weightRange.max}. Giai đoạn trọng số 2 tính gấp đôi giai đoạn trọng số 1.`}
          >
            <Input
              type="number"
              inputMode="numeric"
              min={weightRange.min}
              max={weightRange.max}
              step={1}
              value={stage.weight ?? weightRange.default}
              onChange={(e) => set({ weight: e.target.value === '' ? null : Number(e.target.value) })}
              className="w-24 font-mono"
            />
          </FormField>
        </Group>
        <Group id={`${id}-sec-start`} icon={Flag} title="Điều kiện bắt đầu">
          {/* trong bảng nổi: xếp cột theo bề rộng bảng (container query), không theo màn hình */}
          <div className={cn('grid gap-4', compact ? '@md:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3')}>
            {branches.length > 0 ? (
              // kịch bản nhiều cách làm (TIẾN / LÙI, ĐI / VỀ, LẮP / THÁO…): để trống thì mô phỏng chọn theo giai đoạn trước
              <FormField
                id={`${id}-branch`}
                label="Cách làm"
                error={errors[`${at}.branch`]}
                hint={
                  !stage.branch && suggestedBranch
                    ? `Để trống: mô phỏng chọn theo giai đoạn trước (gợi ý: ${suggestedBranch}).`
                    : 'Để trống: mô phỏng chọn theo giai đoạn trước.'
                }
              >
                <NativeSelect
                  value={stage.branch ?? ''}
                  onChange={(e) => set({ branch: e.target.value || null })}
                >
                  <option value="">Tự chọn theo giai đoạn trước</option>
                  {stage.branch && !branches.includes(stage.branch) ? (
                    <option value={stage.branch}>{stage.branch} (không còn trong kịch bản)</option>
                  ) : null}
                  {branches.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
            ) : null}
            <FormField
              id={`${id}-start`}
              label="Điểm xuất phát"
              hint="Bỏ trống = nối tiếp từ nơi giai đoạn trước kết thúc."
            >
              <NativeSelect
                value={stage.startPointCode ?? ''}
                onChange={(e) => set({ startPointCode: e.target.value || null })}
              >
                <option value="">Nối tiếp giai đoạn trước</option>
                {(scenario?.startPointCodes ?? []).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id={`${id}-engine`} label="Động cơ lúc bắt đầu">
              <NativeSelect
                value={stage.engineRunningAtStart == null ? '' : String(stage.engineRunningAtStart)}
                onChange={(e) =>
                  set({ engineRunningAtStart: e.target.value === '' ? null : e.target.value === 'true' })
                }
              >
                <option value="">Theo kịch bản</option>
                <option value="true">Đang nổ</option>
                <option value="false">Tắt máy</option>
              </NativeSelect>
            </FormField>
            <FormField id={`${id}-attached`} label="Đang kéo lúc bắt đầu">
              <NativeSelect
                value={stage.attachedAtStart ?? ''}
                onChange={(e) => set({ attachedAtStart: (e.target.value || null) as Attached | null })}
              >
                <option value="">Theo kịch bản</option>
                {ATTACHED.map((a) => (
                  <option key={a} value={a}>
                    {ATTACHED_LABELS[a]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>
        </Group>

        <Group id={`${id}-sec-route`} icon={Route} title="Tuyến và điểm kết thúc">
          <div className={cn('grid gap-4', compact ? '@md:grid-cols-2' : 'sm:grid-cols-2')}>
            <FormField id={`${id}-route`} label="Tuyến" error={errors[`${at}.routeCode`]}>
              {routes.length > 0 ? (
                <NativeSelect value={stage.routeCode} onChange={(e) => set({ routeCode: e.target.value })}>
                  {routes.includes(stage.routeCode) ? null : (
                    <option value={stage.routeCode}>{stage.routeCode || 'Chọn tuyến…'}</option>
                  )}
                  {routes.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </NativeSelect>
              ) : (
                <Input
                  value={stage.routeCode}
                  onChange={(e) => set({ routeCode: e.target.value })}
                  className="font-mono"
                />
              )}
            </FormField>
            <FormField id={`${id}-end`} label="Điểm kết thúc" hint="Bỏ trống = theo kịch bản.">
              <Input
                value={stage.endPointCode ?? ''}
                onChange={(e) => set({ endPointCode: e.target.value || null })}
                className="font-mono"
              />
            </FormField>
          </div>
        </Group>

        <Group
          id={`${id}-sec-steps`}
          icon={ListChecks}
          title="Bước bắt buộc"
          aside={scenario ? `${stage.requiredStepOrders.length} / ${steps.length}` : undefined}
        >
          {scenario ? (
            <ul className="grid gap-1.5">
              {steps.map((s) => {
                const checked = stage.requiredStepOrders.includes(s.order);
                return (
                  <li key={s.order}>
                    <label
                      className={cn(
                        'flex cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors',
                        checked ? 'bg-muted' : 'hover:bg-muted/60',
                        s.mandatory && 'cursor-default',
                      )}
                    >
                      <RoundCheck
                        className="mt-0.5"
                        checked={checked}
                        // bước mặc định bắt buộc của kịch bản không bỏ được; bước tuỳ chọn thì giảng viên bật được
                        disabled={readOnly || s.mandatory}
                        onChange={(e) =>
                          set({
                            requiredStepOrders: e.target.checked
                              ? [...stage.requiredStepOrders, s.order].sort((a, b) => a - b)
                              : stage.requiredStepOrders.filter((o) => o !== s.order),
                          })
                        }
                      />
                      <span className="min-w-0 flex-1">
                        {s.order}. {s.instruction}
                      </span>
                      {s.mandatory ? (
                        <span className="flex-none rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          Luôn bắt buộc
                        </span>
                      ) : null}
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Đang tải các bước…</p>
          )}
        </Group>

        <Group id={`${id}-sec-fault`} icon={TriangleAlert} title="Sự cố khẩn cấp" aside="Tối đa 1">
          <div className="grid gap-3">
            <FormField id={`${id}-fault`} label="Sự cố" hint="Chỉ chọn trong những sự cố kịch bản cho phép.">
              <NativeSelect
                value={stage.fault?.faultCode ?? ''}
                onChange={(e) => {
                  const code = e.target.value as FaultCode | '';
                  const option = scenario?.faultOptions.find((f) => f.faultCode === code);
                  set({
                    fault: code
                      ? {
                          faultCode: code,
                          trigger: option?.defaultTrigger ?? {
                            kind: 'TIME_SINCE_STAGE_START',
                            seconds: null,
                          },
                        }
                      : null,
                  });
                }}
              >
                <option value="">Không có sự cố</option>
                {(scenario?.faultOptions ?? []).map((f) => (
                  <option key={f.faultCode} value={f.faultCode}>
                    {FAULT_LABELS[f.faultCode]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            {stage.fault ? (
              <TriggerFields
                id={`${id}-fault-trigger`}
                value={stage.fault.trigger}
                steps={steps}
                error={errors[`${at}.fault.trigger`]}
                onChange={(trigger) => stage.fault && set({ fault: { ...stage.fault, trigger } })}
              />
            ) : null}
          </div>
        </Group>

        <Group id={`${id}-sec-weather`} icon={CloudSun} title="Thời tiết">
          <div className="grid gap-3">
            <div className="grid gap-2">
              <p id={`${id}-weather-label`} className="text-sm font-medium">
                Lúc bắt đầu <span className="text-muted-foreground">· bắt buộc</span>
              </p>
              <WeatherPicker
                label={`Thời tiết lúc bắt đầu giai đoạn ${stage.stageNumber}`}
                presets={withCurrent(stage.startWeatherPresetId)}
                value={stage.startWeatherPresetId}
                onChange={(presetId) => set({ startWeatherPresetId: presetId })}
                disabled={readOnly}
                invalid={Boolean(errors[`${at}.startWeatherPresetId`])}
                describedBy={errors[`${at}.startWeatherPresetId`] ? `${id}-weather-error` : undefined}
              />
              {errors[`${at}.startWeatherPresetId`] ? (
                <p id={`${id}-weather-error`} className="text-xs text-destructive">
                  {errors[`${at}.startWeatherPresetId`]}
                </p>
              ) : null}
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <RoundCheck
                checked={stage.weatherChange != null}
                onChange={(e) =>
                  set({
                    weatherChange: e.target.checked
                      ? { presetId: '', trigger: { kind: 'TIME_SINCE_STAGE_START', seconds: null } }
                      : null,
                  })
                }
              />
              Đổi thời tiết giữa giai đoạn
            </label>
            {stage.weatherChange ? (
              <div className="grid gap-3 rounded-2xl bg-muted/50 p-3">
                <p className="text-sm font-medium">Đổi sang</p>
                <WeatherPicker
                  label={`Thời tiết sau khi đổi, giai đoạn ${stage.stageNumber}`}
                  presets={withCurrent(stage.weatherChange.presetId)}
                  value={stage.weatherChange.presetId}
                  onChange={(presetId) =>
                    stage.weatherChange && set({ weatherChange: { ...stage.weatherChange, presetId } })
                  }
                  disabled={readOnly}
                  invalid={Boolean(errors[`${at}.weatherChange.presetId`])}
                />
                {errors[`${at}.weatherChange.presetId`] ? (
                  <p className="text-xs text-destructive">{errors[`${at}.weatherChange.presetId`]}</p>
                ) : null}
                <TriggerFields
                  id={`${id}-change-trigger`}
                  value={stage.weatherChange.trigger}
                  steps={steps}
                  error={errors[`${at}.weatherChange.trigger`]}
                  onChange={(trigger) =>
                    stage.weatherChange && set({ weatherChange: { ...stage.weatherChange, trigger } })
                  }
                />
              </div>
            ) : null}
          </div>
        </Group>
      </fieldset>
    </article>
  );
}

/** Một nhóm trường của giai đoạn: viền bo tròn, tiêu đề có icon để dễ quét mắt. */
function Group({
  id,
  icon: Icon,
  title,
  aside,
  children,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  aside?: string;
  children: ReactNode;
}) {
  return (
    // scroll-mt: chừa khoảng khi cuộn tới nhóm từ sơ đồ
    <section id={id} className="grid scroll-mt-3 gap-3 rounded-2xl border border-border p-3.5">
      <h4 className="flex items-center gap-2 text-sm font-semibold">
        <span className="grid size-7 place-items-center rounded-full bg-muted">
          <Icon className="size-3.5" aria-hidden />
        </span>
        <span className="flex-1">{title}</span>
        {aside ? <span className="text-xs font-medium text-muted-foreground">{aside}</span> : null}
      </h4>
      {children}
    </section>
  );
}
