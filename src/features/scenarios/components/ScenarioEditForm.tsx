import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, Lock } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useFieldArray, useForm, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/shared/components/FormField';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';

import { toUpdateRequest, useApronMaps, useScenario, useUpdateScenario } from '../api/scenariosApi';
import { GROUP_LABELS, OBJECTIVE_LABELS, ZONE_LABELS, type ApronMap, type Scenario } from '../types';

import { ParticipantsView } from './ParticipantsView';

/** Trần giới hạn vùng khi bản đồ không ghi (khớp `maximum` của hợp đồng). */
const CONTRACT_MAX_KMH = 40;

/** Phần của form hiện ở tab đang mở trong bảng chỉnh (cả form vẫn gắn để giữ chữ đang gõ khi đổi tab). */
export type EditSection = 'info' | 'steps' | 'speed';

interface ScenarioEditFormProps {
  scenarioId: string;
  section: EditSection;
  /** Lưu mà lỗi nằm ở phần khác: chuyển sang tab đó. */
  onSectionError: (section: EditSection) => void;
}

/**
 * P-09 Scenario Editor (SRS 3.4.3) — nằm trong bảng chỉnh của sơ đồ kịch bản (W-05 chi tiết), không còn là hộp thoại.
 * Chỉ sửa phần Portal được phép: mô tả, câu hướng dẫn + mục giáo trình của bước, vùng tốc độ, dung sai (BR-09, BR-35).
 */
export function ScenarioEditForm({ scenarioId, section, onSectionError }: ScenarioEditFormProps) {
  const scenario = useScenario(scenarioId);
  const maps = useApronMaps();

  if (scenario.isPending || maps.isPending) {
    return (
      <>
        <StateBox>
          <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải kịch bản…
        </StateBox>
      </>
    );
  }
  if (scenario.isError || maps.isError) {
    return (
      <>
        <StateBox tone="error">{describeApiError(scenario.error ?? maps.error)}</StateBox>
      </>
    );
  }
  return (
    <EditorForm
      key={scenario.data.rowVersion}
      scenario={scenario.data}
      maps={maps.data}
      section={section}
      onSectionError={onSectionError}
    />
  );
}

/** Tab chứa field (đường dẫn react-hook-form hoặc của API). */
function sectionOf(field: string): EditSection {
  if (field.startsWith('steps')) return 'steps';
  if (/^(speedZones|positionM|headingDeg|completionTolerances)/.test(field)) return 'speed';
  return 'info';
}

/** Giới hạn hệ thống của một vùng cho xe của kịch bản (SRS 3.5.4) — vùng trong kịch bản không được vượt. */
function systemLimits(scenario: Scenario, maps: readonly ApronMap[]): Record<string, number> {
  const map = maps.find((m) => m.code === scenario.mapCode);
  const result: Record<string, number> = {};
  for (const z of map?.speedZones ?? []) {
    if (z.vehicleCode === scenario.vehicleCode) result[z.zoneCode] = z.limitKmh;
  }
  return result;
}

// Ô số để trống → undefined (dung sai không bắt buộc); có chữ thì Number() ra NaN và zod báo lỗi
const optionalNumber = (v: unknown) => (v === '' || v === null || v === undefined ? undefined : Number(v));

function buildSchema(zoneMax: (zoneCode: string) => number) {
  return z.object({
    description: z.string().trim().min(1, 'Ô Mô tả là bắt buộc.'),
    steps: z.array(
      z.object({
        order: z.number(),
        instruction: z.string().trim().min(1, 'Ô Hướng dẫn là bắt buộc.'),
        manualReference: z.string().trim(),
      }),
    ),
    speedZones: z
      .array(z.object({ zoneCode: z.string(), limitKmh: z.number({ error: 'Nhập giới hạn tốc độ.' }) }))
      .superRefine((zones, ctx) => {
        zones.forEach((zone, i) => {
          const max = zoneMax(zone.zoneCode);
          if (Number.isFinite(zone.limitKmh) && (zone.limitKmh < 1 || zone.limitKmh > max)) {
            // MSG-07: giới hạn vùng không vượt giới hạn hệ thống của vùng
            ctx.addIssue({
              code: 'custom',
              path: [i, 'limitKmh'],
              message: `Giới hạn ${ZONE_LABELS[zone.zoneCode] ?? zone.zoneCode} phải từ 1 đến ${max} km/h.`,
            });
          }
        });
      }),
    positionM: z
      .number({ error: 'Nhập số.' })
      .min(0, 'Dung sai không âm.')
      .max(50, 'Dung sai tối đa 50 m.')
      .optional(),
    headingDeg: z
      .number({ error: 'Nhập số.' })
      .min(0, 'Dung sai không âm.')
      .max(180, 'Dung sai tối đa 180°.')
      .optional(),
  });
}
type FormValues = z.infer<ReturnType<typeof buildSchema>>;

function EditorForm({
  scenario,
  maps,
  section,
  onSectionError,
}: {
  scenario: Scenario;
  maps: ApronMap[];
  section: EditSection;
  onSectionError: (section: EditSection) => void;
}) {
  const update = useUpdateScenario(scenario.id);
  const [formError, setFormError] = useState<string | null>(null);
  const limits = systemLimits(scenario, maps);
  const zoneMax = (zoneCode: string) => limits[zoneCode] ?? CONTRACT_MAX_KMH;

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(buildSchema(zoneMax)),
    defaultValues: {
      description: scenario.description,
      steps: scenario.steps.map((s) => ({
        order: s.order,
        instruction: s.instruction,
        manualReference: s.manualReference ?? '',
      })),
      speedZones: (scenario.speedZones ?? []).map((z) => ({ zoneCode: z.zoneCode, limitKmh: z.limitKmh })),
      positionM: scenario.completionTolerances?.positionM,
      headingDeg: scenario.completionTolerances?.headingDeg,
    },
  });
  const steps = useFieldArray({ control, name: 'steps' });
  const zones = useFieldArray({ control, name: 'speedZones' });
  const stepMeta = new Map(scenario.steps.map((s) => [s.order, s]));

  const onSubmit = handleSubmit(
    async (values) => {
      setFormError(null);
      const tolerances = { positionM: values.positionM, headingDeg: values.headingDeg };
      try {
        await update.mutateAsync({
          ...toUpdateRequest(scenario),
          description: values.description.trim(),
          steps: values.steps.map((s) => ({
            order: s.order,
            instruction: s.instruction.trim(),
            manualReference: s.manualReference.trim() === '' ? null : s.manualReference.trim(),
          })),
          speedZones: values.speedZones,
          completionTolerances:
            tolerances.positionM === undefined && tolerances.headingDeg === undefined
              ? undefined
              : tolerances,
        });
        toast.success('Đã lưu thành công.'); // MSG-09
      } catch (error) {
        const first = Object.keys(fieldErrors(error))[0];
        if (first) onSectionError(sectionOf(first));
        for (const [field, message] of Object.entries(fieldErrors(error))) {
          // Dung sai nằm phẳng trong form (positionM, headingDeg), các field khác trùng đường dẫn của API
          setError(field.replace(/^completionTolerances\./, '') as FieldPath<FormValues>, { message });
        }
        setFormError(describeApiError(error));
      }
    },
    (invalid) => {
      // lỗi kiểm tra ở client nằm ở tab khác → chuyển sang tab có lỗi đầu tiên
      const first = Object.keys(invalid)[0];
      if (first) onSectionError(sectionOf(first));
    },
  );

  return (
    <form onSubmit={onSubmit} noValidate className="@container grid gap-6">
      <div className={section === 'info' ? 'grid gap-6' : 'hidden'}>
        <Section title="Thông tin cố định" locked>
          <dl className="grid gap-3 text-sm @md:grid-cols-2 @2xl:grid-cols-3">
            <Item label="Mã kịch bản" value={scenario.code} mono />
            <Item label="Xe" value={scenario.vehicleCode} mono />
            <Item label="Nhóm bài" value={GROUP_LABELS[scenario.exerciseGroup]} />
            <Item label="Bản đồ" value={scenario.mapCode} mono />
            <Item label="Tuyến" value={(scenario.routeCodes ?? []).join(', ') || '—'} mono />
            <Item label="Điểm xuất phát" value={(scenario.startPointCodes ?? []).join(', ') || '—'} mono />
            <Item
              label="Giáo trình"
              value={[
                scenario.syllabusCode,
                scenario.manualSection && `§${scenario.manualSection}`,
                scenario.manualPages,
              ]
                .filter(Boolean)
                .join(' · ')}
              mono
            />
          </dl>
          {scenario.objectives.length > 0 ? (
            <div className="mt-3 grid gap-1 text-sm">
              <p className="text-xs text-muted-foreground">Mục tiêu</p>
              <ol className="grid gap-1">
                {scenario.objectives.map((o) => (
                  <li key={o.order} className="flex flex-wrap gap-2">
                    <span className="font-mono text-muted-foreground">{o.order}.</span>
                    {OBJECTIVE_LABELS[o.type]}
                    {o.targetCode ? <span className="font-mono">{o.targetCode}</span> : null}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </Section>

        <FormField id="scenario-description" label="Mô tả" error={errors.description?.message}>
          <Textarea {...register('description')} rows={3} />
        </FormField>

        <Section title="Thực thể tham gia" locked>
          <ParticipantsView traffic={scenario.apronTraffic ?? null} />
        </Section>
      </div>

      <div className={section === 'steps' ? 'grid gap-6' : 'hidden'}>
        <Section
          title="Các bước"
          hint="Thứ tự bước, mã kiểm tra và bước bắt buộc do nhóm phát triển đặt; chỉ sửa câu hướng dẫn và mục giáo trình."
        >
          {steps.fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">Kịch bản chưa có bước nào.</p>
          ) : (
            <ol className="grid gap-4">
              {steps.fields.map((field, i) => {
                const meta = stepMeta.get(field.order);
                return (
                  <li key={field.id} className="grid gap-2 rounded-md border border-border p-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono text-sm text-foreground">Bước {field.order}</span>
                      {meta?.mandatory ? (
                        <Badge variant="info">Bắt buộc</Badge>
                      ) : (
                        <Badge variant="outline">Tuỳ chọn</Badge>
                      )}
                      {meta ? <span className="font-mono">{meta.checkKey}</span> : null}
                    </div>
                    <div className="grid gap-3 @md:grid-cols-[1fr_10rem]">
                      <FormField
                        id={`step-${i}-instruction`}
                        label="Hướng dẫn"
                        error={errors.steps?.[i]?.instruction?.message}
                      >
                        <Textarea {...register(`steps.${i}.instruction`)} rows={2} />
                      </FormField>
                      <FormField id={`step-${i}-ref`} label="Mục giáo trình">
                        <Input
                          {...register(`steps.${i}.manualReference`)}
                          placeholder="M-096 7.2"
                          className="font-mono"
                        />
                      </FormField>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Section>
      </div>

      <div className={section === 'speed' ? 'grid gap-6' : 'hidden'}>
        <Section
          title="Vùng tốc độ"
          hint="Mỗi vùng không vượt giới hạn hệ thống của xe trong vùng đó (W-06)."
        >
          {zones.fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">Kịch bản không có vùng tốc độ riêng.</p>
          ) : (
            <div className="grid gap-3 @md:grid-cols-2">
              {zones.fields.map((field, i) => (
                <FormField
                  key={field.id}
                  id={`zone-${i}`}
                  label={`${ZONE_LABELS[field.zoneCode] ?? field.zoneCode} (km/h)`}
                  hint={`Tối đa ${zoneMax(field.zoneCode)} km/h`}
                  error={errors.speedZones?.[i]?.limitKmh?.message}
                >
                  <Input
                    type="number"
                    min={1}
                    max={zoneMax(field.zoneCode)}
                    step="any"
                    {...register(`speedZones.${i}.limitKmh`, { valueAsNumber: true })}
                  />
                </FormField>
              ))}
            </div>
          )}
        </Section>

        <Section title="Dung sai hoàn thành" hint="Để trống thì client dùng giá trị mặc định.">
          <div className="grid gap-3 @md:grid-cols-2">
            <FormField id="tolerance-position" label="Vị trí (m)" error={errors.positionM?.message}>
              <Input
                type="number"
                min={0}
                step="any"
                {...register('positionM', { setValueAs: optionalNumber })}
              />
            </FormField>
            <FormField id="tolerance-heading" label="Hướng (độ)" error={errors.headingDeg?.message}>
              <Input
                type="number"
                min={0}
                step="any"
                {...register('headingDeg', { setValueAs: optionalNumber })}
              />
            </FormField>
          </div>
        </Section>
      </div>

      <p className="text-xs text-muted-foreground">
        Thay đổi áp dụng cho bài tập tạo sau khi lưu; phiên bản bài đã duyệt giữ nguyên nội dung lúc duyệt.
      </p>

      {formError ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      ) : null}

      <div className="sticky bottom-0 flex justify-end bg-card pt-2">
        <Button type="submit" disabled={update.isPending || !isDirty}>
          {update.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Lưu kịch bản
        </Button>
      </div>
    </form>
  );
}

function Section({
  title,
  hint,
  locked = false,
  children,
}: {
  title: string;
  hint?: string;
  locked?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={locked ? 'grid gap-3 rounded-lg bg-muted/50 p-4' : 'grid gap-3'}>
      <div className="grid gap-1">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          {locked ? <Lock className="size-3.5 text-muted-foreground" aria-hidden /> : null}
          {title}
          {locked ? <span className="text-xs font-normal text-muted-foreground">(chỉ đọc)</span> : null}
        </h3>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Item({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={mono ? 'font-mono break-all' : undefined}>{value || '—'}</dd>
    </div>
  );
}
