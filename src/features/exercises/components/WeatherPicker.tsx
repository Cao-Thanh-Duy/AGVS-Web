import { CloudFog, CloudRain, Sun, type LucideIcon } from 'lucide-react';

import { WEATHER_LABELS, type WeatherPreset } from '@/features/simulation-settings';
import { cn } from '@/shared/utils/cn';

const ICONS: Record<WeatherPreset['weather'], LucideIcon> = {
  CLEAR: Sun,
  RAIN: CloudRain,
  FOG: CloudFog,
};

interface WeatherPickerProps {
  /** Nhãn cho trình đọc màn hình (nhóm ô không có tiêu đề riêng). */
  label: string;
  presets: readonly WeatherPreset[];
  value: string;
  onChange: (presetId: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * Chọn preset thời tiết bằng ô có icon (trời quang / mưa / sương mù) thay cho ô chọn chữ.
 * Là nhóm radio: Tab vào nhóm, mũi tên đổi lựa chọn như radio gốc của trình duyệt.
 */
export function WeatherPicker({
  label,
  presets,
  value,
  onChange,
  disabled,
  invalid,
  describedBy,
}: WeatherPickerProps) {
  const name = `weather-${label}`;
  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={cn(
        'grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-2 rounded-2xl',
        invalid && 'ring-2 ring-destructive/50 ring-offset-2 ring-offset-background',
      )}
    >
      {presets.map((p) => {
        const Icon = ICONS[p.weather];
        const on = p.id === value;
        return (
          <label
            key={p.id}
            className={cn(
              'group relative flex cursor-pointer items-center gap-2.5 rounded-2xl border p-2.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              on
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card hover:bg-muted',
              disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              type="radio"
              name={name}
              value={p.id}
              checked={on}
              disabled={disabled}
              onChange={() => onChange(p.id)}
              className="sr-only"
            />
            <span
              className={cn(
                'grid size-9 flex-none place-items-center rounded-full',
                on ? 'bg-primary-foreground/15' : 'bg-muted',
              )}
            >
              <Icon className="size-[1.1rem]" aria-hidden />
            </span>
            <span className="grid min-w-0 leading-tight">
              <span className="truncate text-[0.8125rem] font-semibold">{p.name}</span>
              <span className={cn('truncate text-[11px]', on ? 'opacity-75' : 'text-muted-foreground')}>
                {WEATHER_LABELS[p.weather]} · {p.visibilityM.toLocaleString('vi-VN')} m
              </span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
