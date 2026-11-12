import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { FormField } from '@/shared/components/FormField';
import { describeApiError, fieldErrors } from '@/shared/utils/apiErrors';

import { useCreateWeatherPreset, useUpdateWeatherPreset } from '../api/settingsApi';
import {
  INTENSITY_LABELS,
  WEATHER_LABELS,
  type WeatherIntensity,
  type WeatherKind,
  type WeatherPreset,
  type WeatherPresetInput,
} from '../types';

const WEATHERS = Object.keys(WEATHER_LABELS) as WeatherKind[];
const INTENSITIES = Object.keys(INTENSITY_LABELS) as WeatherIntensity[];

const schema = z
  .object({
    name: z.string().trim().min(1, 'Ô Tên là bắt buộc.').max(60, 'Tên dài tối đa 60 ký tự.'), // MSG-06
    weather: z.enum(['CLEAR', 'RAIN', 'FOG']),
    intensity: z.string(),
    visibilityM: z.string().trim().min(1, 'Ô Tầm nhìn là bắt buộc.'),
    surfaceFriction: z.string().trim().min(1, 'Ô Hệ số ma sát là bắt buộc.'),
    status: z.enum(['ACTIVE', 'RETIRED']),
  })
  .superRefine((v, ctx) => {
    const visibility = Number(v.visibilityM);
    if (
      v.visibilityM.trim() !== '' &&
      !(Number.isInteger(visibility) && visibility >= 50 && visibility <= 10000)
    )
      ctx.addIssue({ code: 'custom', path: ['visibilityM'], message: 'Tầm nhìn phải từ 50 đến 10.000 m.' }); // MSG-07
    const friction = Number(v.surfaceFriction.replace(',', '.'));
    if (v.surfaceFriction.trim() !== '' && !(Number.isFinite(friction) && friction >= 0.3 && friction <= 1))
      ctx.addIssue({
        code: 'custom',
        path: ['surfaceFriction'],
        message: 'Hệ số ma sát phải từ 0,30 đến 1,00.', // MSG-07
      });
    if (v.weather !== 'CLEAR' && v.intensity === '')
      ctx.addIssue({ code: 'custom', path: ['intensity'], message: 'Chọn cường độ cho mưa / sương mù.' });
  });
type FormValues = z.infer<typeof schema>;

const DUPLICATE_MESSAGE = 'Tên này đã có. Chọn tên khác.'; // MSG-08

interface WeatherPresetDialogProps {
  open: boolean;
  /** Preset đang sửa; null = thêm mới. */
  preset: WeatherPreset | null;
  onOpenChange: (open: boolean) => void;
}

/** P-W06a thêm / sửa thời tiết dựng sẵn (SRS 3.5.2). */
export function WeatherPresetDialog({ open, preset, onOpenChange }: WeatherPresetDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-xl overflow-y-auto">
        {open ? (
          <PresetForm key={preset?.id ?? 'new'} preset={preset} onClose={() => onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PresetForm({ preset, onClose }: { preset: WeatherPreset | null; onClose: () => void }) {
  const create = useCreateWeatherPreset();
  const update = useUpdateWeatherPreset();
  const pending = create.isPending || update.isPending;
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: preset?.name ?? '',
      weather: preset?.weather ?? 'CLEAR',
      intensity: preset?.intensity ?? '',
      visibilityM: preset?.visibilityM.toString() ?? '10000',
      surfaceFriction: preset?.surfaceFriction.toString() ?? '1',
      status: preset?.status ?? 'ACTIVE',
    },
  });
  const weather = useWatch({ control, name: 'weather' });

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    const body: WeatherPresetInput = {
      name: v.name.trim(),
      weather: v.weather,
      intensity: v.weather === 'CLEAR' ? null : (v.intensity as WeatherIntensity),
      visibilityM: Number(v.visibilityM),
      surfaceFriction: Number(v.surfaceFriction.replace(',', '.')),
      status: v.status,
    };
    try {
      if (preset) await update.mutateAsync({ id: preset.id, body });
      else await create.mutateAsync(body);
      toast.success('Đã lưu thành công.'); // MSG-09
      onClose();
    } catch (error) {
      if (toApiError(error)?.code === 'DUPLICATE') {
        setError('name', { message: DUPLICATE_MESSAGE });
        return;
      }
      for (const [field, message] of Object.entries(fieldErrors(error))) {
        setError(field as FieldPath<FormValues>, { message });
      }
      setFormError(describeApiError(error));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{preset ? 'Sửa thời tiết' : 'Thêm thời tiết'}</DialogTitle>
        <DialogDescription>
          Thay đổi chỉ áp dụng cho phiên bắt đầu sau khi lưu; phiên đã ghi giữ điều kiện lúc chạy.
        </DialogDescription>
      </DialogHeader>

      <FormField id="weather-name" label="Tên" error={errors.name?.message}>
        <Input {...register('name')} autoComplete="off" />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="weather-kind" label="Thời tiết" error={errors.weather?.message}>
          <NativeSelect {...register('weather')}>
            {WEATHERS.map((w) => (
              <option key={w} value={w}>
                {WEATHER_LABELS[w]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          id="weather-intensity"
          label="Cường độ"
          error={errors.intensity?.message}
          hint={weather === 'CLEAR' ? 'Trời quang không có cường độ.' : undefined}
        >
          <NativeSelect {...register('intensity')} disabled={weather === 'CLEAR'}>
            <option value="">{weather === 'CLEAR' ? '—' : 'Chọn…'}</option>
            {INTENSITIES.map((i) => (
              <option key={i} value={i}>
                {INTENSITY_LABELS[i]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          id="weather-visibility"
          label="Tầm nhìn (m)"
          error={errors.visibilityM?.message}
          hint="50 – 10.000"
        >
          <Input {...register('visibilityM')} inputMode="numeric" />
        </FormField>
        <FormField
          id="weather-friction"
          label="Hệ số ma sát mặt đường"
          error={errors.surfaceFriction?.message}
          hint="0,30 – 1,00"
        >
          <Input {...register('surfaceFriction')} inputMode="decimal" />
        </FormField>
      </div>
      <FormField id="weather-status" label="Trạng thái">
        <NativeSelect {...register('status')}>
          <option value="ACTIVE">Đang dùng</option>
          <option value="RETIRED">Ngừng dùng</option>
        </NativeSelect>
      </FormField>

      {formError ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
          Huỷ
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
          Lưu
        </Button>
      </DialogFooter>
    </form>
  );
}
