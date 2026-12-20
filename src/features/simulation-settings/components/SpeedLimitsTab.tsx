import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray, useForm, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FormField } from '@/shared/components/FormField';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';

import { useSpeedLimits, useUpdateSpeedLimits } from '../api/settingsApi';
import { ZONE_LABELS, type SpeedLimit, type SpeedLimitSettings } from '../types';

const schema = z.object({
  limits: z.array(
    z.object({
      vehicleCode: z.string(),
      zoneOrState: z.string(),
      limitKmh: z
        .string()
        .trim()
        .min(1, 'Nhập giới hạn tốc độ.') // MSG-06
        .refine((s) => {
          const n = Number(s.replace(',', '.'));
          return s === '' || (Number.isFinite(n) && n >= 1 && n <= 40);
        }, 'Giới hạn phải từ 1 đến 40 km/h.'), // MSG-07
      source: z.string().trim().min(1, 'Nhập mục giáo trình hoặc “Đề xuất của nhóm”.'), // MSG-06
    }),
  ),
  overspeedToleranceSec: z
    .string()
    .trim()
    .min(1, 'Ô Dung sai quá tốc là bắt buộc.')
    .refine((s) => {
      const n = Number(s);
      return s === '' || (Number.isInteger(n) && n >= 1 && n <= 5);
    }, 'Dung sai phải là số nguyên từ 1 đến 5 giây.'),
});
type FormValues = z.infer<typeof schema>;

/** W-06 tab Speed limits (SRS 3.5.4): giới hạn theo xe và vùng, kèm nguồn giáo trình; dung sai quá tốc. */
export function SpeedLimitsTab() {
  const query = useSpeedLimits();
  if (query.isPending)
    return (
      <StateBox>
        <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải giới hạn tốc độ…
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
  return <SpeedForm key={query.dataUpdatedAt} settings={query.data} />;
}

function SpeedForm({ settings }: { settings: SpeedLimitSettings }) {
  const update = useUpdateSpeedLimits();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      limits: settings.limits.map((l) => ({
        vehicleCode: l.vehicleCode,
        zoneOrState: l.zoneOrState,
        limitKmh: String(l.limitKmh),
        source: l.source,
      })),
      overspeedToleranceSec: String(settings.overspeedToleranceSec),
    },
  });
  const { fields } = useFieldArray({ control, name: 'limits' });

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      await update.mutateAsync({
        limits: v.limits.map((l) => ({
          vehicleCode: l.vehicleCode,
          zoneOrState: l.zoneOrState as SpeedLimit['zoneOrState'],
          limitKmh: Number(l.limitKmh.replace(',', '.')),
          source: l.source.trim(),
        })),
        overspeedToleranceSec: Number(v.overspeedToleranceSec),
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
        Giới hạn hệ thống theo xe và vùng, hiện trên HUD của client. Hạ giới hạn thì vùng tốc độ riêng của
        kịch bản vượt mức mới cũng bị hạ theo. Cột Nguồn ghi mục giáo trình; giá trị không có trong giáo trình
        thì ghi “Đề xuất của nhóm”.
      </p>

      <div className="overflow-x-auto rounded-lg border border-border">
        <Table>
          <caption className="sr-only">Giới hạn tốc độ theo xe và vùng</caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-24">Xe</TableHead>
              <TableHead>Vùng / trạng thái</TableHead>
              <TableHead className="w-36">Giới hạn (km/h)</TableHead>
              <TableHead className="min-w-56">Nguồn giáo trình</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fields.map((f, i) => {
              const e = errors.limits?.[i];
              const zone = ZONE_LABELS[f.zoneOrState as SpeedLimit['zoneOrState']] ?? f.zoneOrState;
              const row = `${f.vehicleCode} – ${zone}`;
              return (
                <TableRow key={f.id} className="align-top">
                  <TableCell className="font-mono">{f.vehicleCode}</TableCell>
                  <TableCell>{zone}</TableCell>
                  <TableCell>
                    <Input
                      {...register(`limits.${i}.limitKmh`)}
                      inputMode="decimal"
                      aria-label={`Giới hạn tốc độ ${row}`}
                      aria-invalid={e?.limitKmh ? true : undefined}
                      className="w-24 font-mono"
                    />
                    {e?.limitKmh ? (
                      <p role="alert" className="mt-1 text-xs text-destructive">
                        {e.limitKmh.message}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <Input
                      {...register(`limits.${i}.source`)}
                      aria-label={`Nguồn giáo trình ${row}`}
                      aria-invalid={e?.source ? true : undefined}
                    />
                    {e?.source ? (
                      <p role="alert" className="mt-1 text-xs text-destructive">
                        {e.source.message}
                      </p>
                    ) : null}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <FormField
        id="overspeed-tolerance"
        label="Dung sai quá tốc (giây)"
        hint="Quá giới hạn liên tục lâu hơn số giây này mới tính lỗi (từ 1 đến 5 giây)."
        error={errors.overspeedToleranceSec?.message}
        className="max-w-xs"
      >
        <Input {...register('overspeedToleranceSec')} inputMode="numeric" className="font-mono" />
      </FormField>

      {formError ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      ) : null}
      <div>
        <Button type="submit" disabled={update.isPending || !isDirty}>
          {update.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Lưu giới hạn tốc độ
        </Button>
      </div>
    </form>
  );
}
