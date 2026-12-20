import { LoaderCircle } from 'lucide-react';

import { GROUP_LABELS, groupOf, useAllVehicles, type Vehicle } from '@/features/vehicles';
import { RoundCheck } from '@/shared/components/RoundCheck';
import { cn } from '@/shared/utils/cn';

interface VehiclePickerProps {
  value: readonly string[];
  onChange: (ids: string[]) => void;
  error?: string;
  disabled?: boolean;
}

/** Chọn xe / thiết bị dùng một bản giáo trình (contract.67): chia nhóm Xe · Thiết bị kéo đẩy, chọn được nhiều. */
export function VehiclePicker({ value, onChange, error, disabled }: VehiclePickerProps) {
  const vehicles = useAllVehicles();
  const chosen = new Set(value);
  const toggle = (id: string) => onChange(chosen.has(id) ? value.filter((v) => v !== id) : [...value, id]);

  if (vehicles.isPending)
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải danh sách xe…
      </p>
    );
  if (vehicles.isError)
    return <p className="text-sm text-destructive">Không tải được danh sách xe. Tải lại trang.</p>;

  const groups = (['VEHICLE', 'EQUIPMENT'] as const)
    .map((g) => ({
      group: g,
      items: (vehicles.data ?? [])
        .filter((v) => groupOf(v) === g)
        .sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <fieldset className="grid gap-3" aria-invalid={error ? true : undefined} disabled={disabled}>
      <legend className="mb-1 text-sm font-medium">
        Dùng cho xe / thiết bị{' '}
        <span className="font-normal text-muted-foreground">· chọn một hoặc nhiều</span>
      </legend>
      <div
        className={cn(
          'grid max-h-64 gap-3 overflow-y-auto rounded-2xl border p-3',
          error ? 'border-destructive' : 'border-border',
        )}
      >
        {groups.map(({ group, items }) => (
          <div key={group} className="grid gap-1">
            <p className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {GROUP_LABELS[group]}
            </p>
            {items.map((v) => (
              <VehicleRow key={v.id} vehicle={v} checked={chosen.has(v.id)} onToggle={() => toggle(v.id)} />
            ))}
          </div>
        ))}
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function VehicleRow({
  vehicle: v,
  checked,
  onToggle,
}: {
  vehicle: Vehicle;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-muted/60">
      <RoundCheck checked={checked} onChange={onToggle} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">{v.name}</span>
        <span className="block truncate font-mono text-xs text-muted-foreground">
          {v.code}
          {v.status === 'DRAFT' ? ' · bản nháp' : v.status === 'RETIRED' ? ' · ngừng dùng' : ''}
        </span>
      </span>
    </label>
  );
}
