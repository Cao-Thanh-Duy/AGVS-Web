import { ArrowDown, ArrowUp, LoaderCircle, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import type { Scenario } from '@/features/scenarios';
import { WEATHER_LABELS, type WeatherPreset } from '@/features/simulation-settings';
import { FormField } from '@/shared/components/FormField';
import { cn } from '@/shared/utils/cn';

import { ATTACHED_LABELS, FAULT_LABELS, type ExerciseStageInput, type FaultCode } from '../types';
import type { Errors } from '../utils/draft';

import { TriggerFields } from './TriggerFields';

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
}

const presetLabel = (p: WeatherPreset) =>
  `${p.name} (${WEATHER_LABELS[p.weather]}, tầm nhìn ${p.visibilityM.toLocaleString('vi-VN')} m)`;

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

  return (
    <article
      aria-label={`Giai đoạn ${stage.stageNumber}`}
      className={cn('grid min-w-0 gap-5', compact ? 'p-1' : 'rounded-lg border border-border p-4')}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Giai đoạn {stage.stageNumber}</p>
          <h3 className="font-medium">
            {scenario ? (
              <>
                <span className="font-mono text-sm">{scenario.code}</span> · {scenario.name}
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

      <fieldset disabled={readOnly} className="grid min-w-0 gap-5">
        <div className={cn('grid gap-4 sm:grid-cols-2', !compact && 'lg:grid-cols-3')}>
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

        <div className="grid gap-2">
          <p className="text-sm font-medium">Bước bắt buộc</p>
          {scenario ? (
            <ul className="grid gap-1.5">
              {steps.map((s) => {
                const checked = stage.requiredStepOrders.includes(s.order);
                return (
                  <li key={s.order}>
                    <label className="flex cursor-pointer items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 cursor-pointer accent-primary disabled:cursor-not-allowed"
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
                      <span>
                        {s.order}. {s.instruction}
                        {s.mandatory ? <span className="text-muted-foreground"> · luôn bắt buộc</span> : null}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Đang tải các bước…</p>
          )}
        </div>

        <div className="grid gap-3">
          <FormField
            id={`${id}-fault`}
            label="Sự cố (tuỳ chọn)"
            hint="Tối đa một sự cố mỗi giai đoạn, chọn trong những sự cố kịch bản cho phép."
          >
            <NativeSelect
              value={stage.fault?.faultCode ?? ''}
              onChange={(e) => {
                const code = e.target.value as FaultCode | '';
                const option = scenario?.faultOptions.find((f) => f.faultCode === code);
                set({
                  fault: code
                    ? {
                        faultCode: code,
                        trigger: option?.defaultTrigger ?? { kind: 'TIME_SINCE_STAGE_START', seconds: null },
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

        <div className="grid gap-3">
          <FormField
            id={`${id}-weather`}
            label="Thời tiết lúc bắt đầu"
            error={errors[`${at}.startWeatherPresetId`]}
          >
            <NativeSelect
              value={stage.startWeatherPresetId}
              onChange={(e) => set({ startWeatherPresetId: e.target.value })}
            >
              <option value="">Chọn thời tiết…</option>
              {withCurrent(stage.startWeatherPresetId).map((p) => (
                <option key={p.id} value={p.id}>
                  {presetLabel(p)}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 cursor-pointer accent-primary"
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
            <div className="grid gap-3 rounded-md bg-muted/40 p-3">
              <FormField id={`${id}-change`} label="Đổi sang" error={errors[`${at}.weatherChange.presetId`]}>
                <NativeSelect
                  value={stage.weatherChange.presetId}
                  onChange={(e) =>
                    stage.weatherChange &&
                    set({ weatherChange: { ...stage.weatherChange, presetId: e.target.value } })
                  }
                >
                  <option value="">Chọn thời tiết…</option>
                  {withCurrent(stage.weatherChange.presetId).map((p) => (
                    <option key={p.id} value={p.id}>
                      {presetLabel(p)}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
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
      </fieldset>
    </article>
  );
}
