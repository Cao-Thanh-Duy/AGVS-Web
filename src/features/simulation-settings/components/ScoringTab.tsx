import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, RotateCcw } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { useFieldArray, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RoundCheck } from '@/shared/components/RoundCheck';
import { FormField } from '@/shared/components/FormField';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';

import { useScoreRules, useUpdateScoreRules } from '../api/settingsApi';
import {
  ALWAYS_CRITICAL,
  GROUP_LABELS,
  MISTAKE_LABELS,
  type MistakeGroup,
  type MistakeType,
  type ScoringSettings,
} from '../types';

const CRITICAL_PENALTY = 100;

const isInt = (s: string, lo: number, hi: number) => {
  const n = Number(s);
  return s.trim() !== '' && Number.isInteger(n) && n >= lo && n <= hi;
};
const intField = (label: string, lo: number, hi: number) =>
  z
    .string()
    .trim()
    .min(1, `Ô ${label} là bắt buộc.`) // MSG-06
    .refine((s) => s === '' || isInt(s, lo, hi), `${label} phải là số nguyên từ ${lo} đến ${hi}.`); // MSG-07

const rangeSchema = (label: string, lo: number, hi: number) =>
  z
    .object({
      default: intField(`${label} mặc định`, lo, hi),
      min: intField(`${label} tối thiểu`, lo, hi),
      max: intField(`${label} tối đa`, lo, hi),
    })
    .superRefine((v, ctx) => {
      if (![v.default, v.min, v.max].every((s) => isInt(s, lo, hi))) return;
      const [d, mn, mx] = [Number(v.default), Number(v.min), Number(v.max)];
      if (mn > mx)
        ctx.addIssue({
          code: 'custom',
          path: ['min'],
          message: `${label}: tối thiểu không được lớn hơn tối đa.`,
        });
      else if (d < mn || d > mx)
        ctx.addIssue({
          code: 'custom',
          path: ['default'],
          message: `${label} mặc định phải nằm giữa tối thiểu và tối đa.`,
        });
    });

const ruleSchema = z
  .object({
    mistakeType: z.string(),
    defaultPenalty: intField('Điểm trừ mặc định', 0, 100),
    minPenalty: intField('Điểm trừ tối thiểu', 0, 100),
    maxPenalty: intField('Điểm trừ tối đa', 0, 100),
    critical: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (![v.defaultPenalty, v.minPenalty, v.maxPenalty].every((s) => isInt(s, 0, 100))) return;
    const [d, mn, mx] = [Number(v.defaultPenalty), Number(v.minPenalty), Number(v.maxPenalty)];
    if (mn > mx)
      ctx.addIssue({ code: 'custom', path: ['minPenalty'], message: 'Tối thiểu không được lớn hơn tối đa.' }); // MSG-07
    else if (d < mn || d > mx)
      ctx.addIssue({
        code: 'custom',
        path: ['defaultPenalty'],
        message: 'Mặc định phải nằm giữa tối thiểu và tối đa.',
      });
  });

const fmt = (n: number) => String(n).replace('.', ',');

// hệ số nhóm lỗi: bước 0,1 trong khoảng máy chủ cho (mặc định 0,5 – 2); nhận cả dấu phẩy
const parseWeight = (s: string) => Number(s.trim().replace(',', '.'));
const groupSchema = z
  .object({ group: z.string(), weight: z.string(), min: z.number(), max: z.number() })
  .superRefine((v, ctx) => {
    const n = parseWeight(v.weight);
    const tenths = Math.round(n * 10);
    if (
      v.weight.trim() === '' ||
      !Number.isFinite(n) ||
      Math.abs(n * 10 - tenths) > 1e-9 ||
      n < v.min ||
      n > v.max
    )
      ctx.addIssue({
        code: 'custom',
        path: ['weight'],
        message: `Hệ số phải từ ${fmt(v.min)} đến ${fmt(v.max)}, bước 0,1.`, // MSG-07
      });
  });

// contract.66 (Hoàng 19/12): xếp loại theo điểm — từng bài (Giỏi ≥ Khá) và tổng kết học viên theo điểm TB (Giỏi ≥ Khá ≥ Trung bình);
// thời gian xếp riêng: Nhanh ≤ Đúng giờ (% thời gian ước tính, 10 – 300)
const levelSchema = z
  .object({
    excellentScore: intField('Điểm Giỏi', 0, 100),
    goodScore: intField('Điểm Khá', 0, 100),
    summaryExcellentScore: intField('Điểm TB Giỏi', 0, 100),
    summaryGoodScore: intField('Điểm TB Khá', 0, 100),
    summaryAverageScore: intField('Điểm TB Trung bình', 0, 100),
    fastTimePct: intField('Thời gian Nhanh', 10, 300),
    onTimePct: intField('Thời gian Đúng giờ', 10, 300),
  })
  .superRefine((v, ctx) => {
    const n = (s: string) => Number(s);
    if (isInt(v.excellentScore, 0, 100) && isInt(v.goodScore, 0, 100) && n(v.excellentScore) < n(v.goodScore))
      ctx.addIssue({
        code: 'custom',
        path: ['excellentScore'],
        message: 'Điểm Giỏi không được thấp hơn điểm Khá.',
      });
    const summary = [v.summaryExcellentScore, v.summaryGoodScore, v.summaryAverageScore];
    if (
      summary.every((s) => isInt(s, 0, 100)) &&
      !(n(summary[0]!) >= n(summary[1]!) && n(summary[1]!) >= n(summary[2]!))
    )
      ctx.addIssue({
        code: 'custom',
        path: ['summaryGoodScore'],
        message: 'Điểm TB phải giảm dần: Giỏi ≥ Khá ≥ Trung bình.',
      });
    if (isInt(v.fastTimePct, 10, 300) && isInt(v.onTimePct, 10, 300) && n(v.fastTimePct) > n(v.onTimePct))
      ctx.addIssue({
        code: 'custom',
        path: ['onTimePct'],
        message: 'Mốc Đúng giờ không được nhỏ hơn mốc Nhanh.',
      });
  });
type LevelKey = keyof z.infer<typeof levelSchema>;
const LEVEL_GROUPS: { title: string; note: string; fields: [LevelKey, string, string][] }[] = [
  {
    title: 'Từng bài',
    note: 'Bài không đạt là Cần luyện thêm; đạt mà dưới mốc Khá là Trung bình.',
    fields: [
      ['excellentScore', 'Giỏi — điểm từ', 'điểm bài'],
      ['goodScore', 'Khá — điểm từ', 'điểm bài'],
    ],
  },
  {
    title: 'Tổng kết học viên (lớp, khoá)',
    note: 'Theo điểm TB theo trọng số bài giao; bài quá hạn chưa làm tính 0. Dưới mốc Trung bình là Cần luyện thêm.',
    fields: [
      ['summaryExcellentScore', 'Giỏi — điểm TB từ', 'điểm'],
      ['summaryGoodScore', 'Khá — điểm TB từ', 'điểm'],
      ['summaryAverageScore', 'Trung bình — điểm TB từ', 'điểm'],
    ],
  },
  {
    title: 'Thời gian (xếp riêng, không ảnh hưởng xếp loại điểm)',
    note: 'So với thời gian ước tính của bài; quá mốc Đúng giờ là Chậm.',
    fields: [
      ['fastTimePct', 'Nhanh — tối đa', '% ước tính'],
      ['onTimePct', 'Đúng giờ — tối đa', '% ước tính'],
    ],
  },
];
const DEFAULT_LEVELS = {
  excellentScore: 90,
  goodScore: 80,
  summaryExcellentScore: 80,
  summaryGoodScore: 65,
  summaryAverageScore: 50,
  fastTimePct: 80,
  onTimePct: 100,
};

const schema = z.object({
  rules: z.array(ruleSchema),
  passThreshold: rangeSchema('Ngưỡng đạt', 0, 100),
  timeLimitMin: rangeSchema('Giới hạn thời gian', 1, 120),
  groups: z.array(groupSchema),
  stageWeight: rangeSchema('Trọng số giai đoạn', 1, 10),
  levels: levelSchema,
});

type FormValues = z.infer<typeof schema>;

const toStrings = (r: { default: number; min: number; max: number }) => ({
  default: String(r.default),
  min: String(r.min),
  max: String(r.max),
});
const toNumbers = (r: { default: string; min: string; max: string }) => ({
  default: Number(r.default),
  min: Number(r.min),
  max: Number(r.max),
});

const labelOf = (t: string) => MISTAKE_LABELS[t as MistakeType] ?? t;

/** W-06 tab Scoring rules (SRS 3.5.3): điểm trừ mặc định + khoảng cho phép, ngưỡng đạt, giới hạn thời gian. */
export function ScoringTab() {
  const query = useScoreRules();
  if (query.isPending)
    return (
      <StateBox>
        <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải quy tắc chấm điểm…
      </StateBox>
    );
  if (query.isError)
    return (
      <StateBox tone="error">
        {describeApiError(query.error)}
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
          <RotateCcw aria-hidden /> Thử lại
        </Button>
      </StateBox>
    );
  // key theo thời điểm dữ liệu mới → form dựng lại từ bản Backend vừa trả
  return <ScoringForm key={query.dataUpdatedAt} settings={query.data} />;
}

function ScoringForm({ settings }: { settings: ScoringSettings }) {
  const update = useUpdateScoreRules();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    trigger,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      rules: settings.rules.map((r) => ({
        mistakeType: r.mistakeType,
        defaultPenalty: String(r.defaultPenalty),
        minPenalty: String(r.minPenalty),
        maxPenalty: String(r.maxPenalty),
        critical: r.critical,
      })),
      passThreshold: toStrings(settings.passThreshold),
      timeLimitMin: toStrings(settings.timeLimitMin),
      groups: (settings.groups ?? []).map((g) => ({
        group: g.group,
        weight: fmt(g.weight),
        min: g.min ?? 0.5,
        max: g.max ?? 2,
      })),
      stageWeight: toStrings(settings.stageWeight ?? { default: 1, min: 1, max: 5 }),
      levels: Object.fromEntries(
        Object.entries(settings.levels ?? DEFAULT_LEVELS).map(([k, n]) => [k, String(n)]),
      ) as Record<LevelKey, string>,
    },
  });
  const { fields: groupFields } = useFieldArray({ control, name: 'groups' });
  const groupOf = new Map(settings.rules.map((r) => [r.mistakeType, r.group]));
  const { fields } = useFieldArray({ control, name: 'rules' });
  const criticalFlags = useWatch({ control, name: 'rules' }).map((r) => r.critical);
  // Duy 09/12: tích Nguy hiểm thì điểm trừ thành 100 / 100 / 100 (Backend cũng ép); bỏ tích thì trả số cũ
  const [savedPenalties] = useState(() => new Map<number, [string, string, string]>());
  const toggleCritical = (i: number, critical: boolean) => {
    const keys = ['defaultPenalty', 'minPenalty', 'maxPenalty'] as const;
    // Đặt đủ 3 ô rồi mới kiểm cả dòng: kiểm từng ô ngay khi đặt thì ô Mặc định bị so với Tối thiểu / Tối đa còn là 100 → báo lỗi sai
    const opts = { shouldDirty: true };
    if (critical) {
      const r = getValues(`rules.${i}`);
      savedPenalties.set(i, [r.defaultPenalty, r.minPenalty, r.maxPenalty]);
      keys.forEach((k) => setValue(`rules.${i}.${k}`, String(CRITICAL_PENALTY), opts));
    } else {
      const old = savedPenalties.get(i);
      if (old) keys.forEach((k, j) => setValue(`rules.${i}.${k}`, old[j] ?? '', opts));
    }
    void trigger(`rules.${i}`);
  };

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      await update.mutateAsync({
        rules: v.rules.map((r) => ({
          mistakeType: r.mistakeType as MistakeType,
          defaultPenalty: Number(r.defaultPenalty),
          minPenalty: Number(r.minPenalty),
          maxPenalty: Number(r.maxPenalty),
          // va chạm tàu bay / người luôn CRITICAL (BR-16)
          critical: ALWAYS_CRITICAL.has(r.mistakeType as MistakeType) ? true : r.critical,
        })),
        passThreshold: toNumbers(v.passThreshold),
        timeLimitMin: toNumbers(v.timeLimitMin),
        // máy chủ cũ không có trọng số thì không gửi (giữ nguyên)
        ...(settings.groups
          ? {
              groups: v.groups.map((g) => ({
                group: g.group as MistakeGroup,
                label: GROUP_LABELS[g.group as MistakeGroup] ?? g.group,
                weight: parseWeight(g.weight),
                min: g.min,
                max: g.max,
              })),
            }
          : {}),
        ...(settings.stageWeight ? { stageWeight: toNumbers(v.stageWeight) } : {}),
        ...(settings.levels
          ? {
              levels: Object.fromEntries(Object.entries(v.levels).map(([k, s]) => [k, Number(s)])) as Record<
                LevelKey,
                number
              >,
            }
          : {}),
      });
      toast.success('Đã lưu thành công.'); // MSG-09
    } catch (error) {
      for (const [field, message] of Object.entries(fieldErrors(error))) {
        setError(field as FieldPath<FormValues>, { message });
      }
      setFormError(describeApiError(error));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <p className="max-w-prose text-sm text-muted-foreground">
        Điểm trừ mặc định và khoảng cho phép khi soạn bài. Giá trị mới áp dụng cho phiên bản bài tạo sau khi
        lưu; bài đã duyệt không đổi. Mức độ tự theo điểm trừ: 0–5 Nhẹ, 6–10 Nặng, 11–30 Rất nặng, từ 31 Nghiêm
        trọng (vẫn làm tiếp). Loại lỗi đánh dấu Nguy hiểm đánh rớt bài; va chạm tàu bay hoặc người luôn Nguy
        hiểm.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <RangeFields
          title="Ngưỡng đạt (điểm)"
          prefix="passThreshold"
          register={register}
          errors={errors.passThreshold}
        />
        <RangeFields
          title="Giới hạn thời gian (phút)"
          prefix="timeLimitMin"
          register={register}
          errors={errors.timeLimitMin}
        />
      </div>

      {settings.groups ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* hội đồng 12/12: Training Manager chỉnh mức nặng nhẹ theo nhóm lỗi; chỉ áp cho phiên bản bài lưu sau đó */}
          <fieldset className="grid gap-3 rounded-lg border border-border p-4">
            <legend className="px-1 text-sm font-medium">Hệ số nhóm lỗi</legend>
            <p className="text-xs text-muted-foreground">
              Điểm trừ thật = điểm trừ của quy tắc × hệ số nhóm (làm tròn, tối đa 100). Bài định sẵn lên phiên
              bản mới ngay; bài đã duyệt hoặc đang giao giữ hệ số cũ.
            </p>
            <div className="grid gap-3 sm:grid-cols-4">
              {groupFields.map((g, i) => (
                <FormField
                  key={g.id}
                  id={`group-${g.group}`}
                  label={GROUP_LABELS[g.group as MistakeGroup] ?? g.group}
                  error={errors.groups?.[i]?.weight?.message}
                  hint={`${fmt(g.min)} – ${fmt(g.max)}`}
                >
                  <Input {...register(`groups.${i}.weight`)} inputMode="decimal" className="font-mono" />
                </FormField>
              ))}
            </div>
          </fieldset>
          <RangeFields
            title="Trọng số giai đoạn (người soạn chọn trong khoảng)"
            prefix="stageWeight"
            register={register}
            errors={errors.stageWeight}
          />
        </div>
      ) : null}

      {settings.levels ? (
        <fieldset className="grid gap-3 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">Xếp loại trình độ</legend>
          {LEVEL_GROUPS.map((group) => (
            <div key={group.title} className="grid gap-2">
              <p className="text-sm font-medium">{group.title}</p>
              <p className="text-xs text-muted-foreground">{group.note}</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.fields.map(([key, label, hint]) => (
                  <FormField
                    key={key}
                    id={`levels-${key}`}
                    label={label}
                    hint={hint}
                    error={errors.levels?.[key]?.message}
                  >
                    <Input {...register(`levels.${key}`)} inputMode="numeric" className="font-mono" />
                  </FormField>
                ))}
              </div>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Đổi mốc thì kết quả cũ xếp loại lại theo mốc mới.</p>
        </fieldset>
      ) : null}

      <div className="overflow-x-auto rounded-lg border border-border">
        <Table>
          <caption className="sr-only">Quy tắc chấm điểm theo loại lỗi</caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Loại lỗi</TableHead>
              <TableHead className="w-32">Mặc định</TableHead>
              <TableHead className="w-32">Tối thiểu</TableHead>
              <TableHead className="w-32">Tối đa</TableHead>
              <TableHead
                className="w-28"
                title="Lỗi Nguy hiểm đánh rớt bài; mức độ các lỗi khác tự theo điểm trừ"
              >
                Nguy hiểm
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fields.map((f, i) => {
              const e = errors.rules?.[i];
              const name = labelOf(f.mistakeType);
              const locked = ALWAYS_CRITICAL.has(f.mistakeType as MistakeType);
              const critical = locked || criticalFlags[i] === true;
              return (
                <TableRow key={f.id} className="align-top">
                  <TableCell>
                    <span className="font-medium">{name}</span>
                    <span className="block font-mono text-xs text-muted-foreground">
                      {f.mistakeType}
                      {groupOf.get(f.mistakeType as MistakeType) ? (
                        <span className="font-sans">
                          {' '}
                          · {GROUP_LABELS[groupOf.get(f.mistakeType as MistakeType) as MistakeGroup]}
                        </span>
                      ) : null}
                    </span>
                  </TableCell>
                  {(
                    [
                      ['defaultPenalty', 'mặc định'],
                      ['minPenalty', 'tối thiểu'],
                      ['maxPenalty', 'tối đa'],
                    ] as const
                  ).map(([key, label]) => (
                    <TableCell key={key}>
                      <Input
                        {...register(`rules.${i}.${key}`)}
                        readOnly={critical}
                        // Duy 09/12: lỗi chỉ tô viền ô (chữ lỗi dưới ô làm lệch hàng) — câu lỗi ở tooltip và cho trình đọc màn hình
                        title={e?.[key]?.message ?? (critical ? 'Lỗi Nguy hiểm luôn trừ 100' : undefined)}
                        inputMode="numeric"
                        aria-label={`Điểm trừ ${label} – ${name}`}
                        aria-invalid={e?.[key] ? true : undefined}
                        className="w-24 font-mono"
                      />
                      {e?.[key]?.message ? (
                        <span role="alert" className="sr-only">
                          {e[key].message}
                        </span>
                      ) : null}
                    </TableCell>
                  ))}
                  <TableCell>
                    {/* cao bằng ô nhập (h-10) để vòng tròn nằm giữa hàng; không truyền cỡ vào RoundCheck —
                        khung nhỏ hơn ô 20 px làm dấu tích lệch khỏi tâm vòng */}
                    <div className="flex h-10 items-center gap-2">
                      {locked ? (
                        // luôn bật (BR-16): không đăng ký với form vì ô disabled làm RHF coi giá trị là undefined
                        <>
                          <RoundCheck
                            checked
                            disabled
                            readOnly
                            aria-label={`Lỗi nguy hiểm (đánh rớt bài) – ${name}`}
                            className="cursor-not-allowed"
                          />
                          <span className="text-xs text-muted-foreground">luôn bật</span>
                        </>
                      ) : (
                        <RoundCheck
                          {...register(`rules.${i}.critical`, {
                            onChange: (ev: ChangeEvent<HTMLInputElement>) =>
                              toggleCritical(i, ev.target.checked),
                          })}
                          aria-label={`Lỗi nguy hiểm (đánh rớt bài) – ${name}`}
                        />
                      )}
                    </div>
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
          Lưu quy tắc chấm điểm
        </Button>
        {update.isPending && settings.groups ? (
          <span role="status" className="ml-3 text-sm text-muted-foreground">
            Đang lưu và đưa các bài định sẵn lên phiên bản mới, có thể mất khoảng nửa phút…
          </span>
        ) : null}
      </div>
    </form>
  );
}

type RangeKey = 'passThreshold' | 'timeLimitMin' | 'stageWeight';

function RangeFields({
  title,
  prefix,
  register,
  errors,
}: {
  title: string;
  prefix: RangeKey;
  register: ReturnType<typeof useForm<FormValues>>['register'];
  errors?: Partial<Record<'default' | 'min' | 'max', { message?: string }>>;
}) {
  return (
    <fieldset className="grid gap-3 rounded-lg border border-border p-4">
      <legend className="px-1 text-sm font-medium">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ['default', 'Mặc định'],
            ['min', 'Tối thiểu'],
            ['max', 'Tối đa'],
          ] as const
        ).map(([key, label]) => (
          <FormField key={key} id={`${prefix}-${key}`} label={label} error={errors?.[key]?.message}>
            <Input {...register(`${prefix}.${key}`)} inputMode="numeric" className="font-mono" />
          </FormField>
        ))}
      </div>
    </fieldset>
  );
}
