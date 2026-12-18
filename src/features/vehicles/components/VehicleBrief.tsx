import { LoaderCircle } from 'lucide-react';

import { VehicleModelView } from '@/shared/components/VehicleModelView';
import { vehicleModelId } from '@/shared/constants/vehicleModels';

import { useVehicle } from '../api/vehiclesApi';

/** Số thông số hiện trong tóm tắt: đủ hình dung xe, không thành bảng dài. */
const SPEC_COUNT = 4;

/**
 * Thông tin sơ bộ của một xe (Duy 18/12: chọn xe lúc soạn bài tập thì thấy luôn xe đó): mô hình 3D như thẻ W-04, tên, nhóm, vài thông số và
 * câu Tác dụng của bảng Tổng quan.
 */
export function VehicleBrief({ vehicleId }: { vehicleId: string }) {
  const vehicle = useVehicle(vehicleId);
  if (vehicle.isPending)
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải thông tin xe…
      </p>
    );
  if (vehicle.isError) return null;
  const v = vehicle.data;
  const model = vehicleModelId(v.code);
  const specs = (v.specifications ?? []).slice(0, SPEC_COUNT);
  const summary = v.overview?.summary?.trim();
  return (
    <section
      aria-label={`Thông tin sơ bộ ${v.name}`}
      className="grid gap-4 rounded-2xl border border-border bg-card p-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]"
    >
      <div className="aspect-[16/10] overflow-hidden rounded-xl bg-[radial-gradient(70%_55%_at_50%_65%,var(--p-card),var(--p-surface))]">
        {model ? <VehicleModelView vehicle={model} /> : null}
      </div>
      <div className="grid min-w-0 content-start gap-2">
        <div>
          <p className="text-sm font-semibold">{v.name}</p>
          <p className="text-xs text-muted-foreground">
            <span className="font-mono">{v.code}</span>
            {v.type?.name ? ` · ${v.type.name}` : ''}
          </p>
        </div>
        {specs.length > 0 ? (
          <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            {specs.map((s) => (
              <div key={s.label} className="min-w-0">
                <dt className="truncate text-muted-foreground">{s.label}</dt>
                <dd className="m-0 truncate">{s.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {summary ? <p className="line-clamp-3 text-xs text-muted-foreground">{summary}</p> : null}
      </div>
    </section>
  );
}
