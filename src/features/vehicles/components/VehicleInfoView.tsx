import { cn } from '@/shared/utils/cn';

import { groupOf, isUploaded, type VehicleDetail } from '../types';

/** 5 mục chữ bảng Tổng quan ở màn Tìm hiểu xe (cùng thứ tự với form). */
const OVERVIEW: { key: keyof NonNullable<VehicleDetail['overview']>; label: string }[] = [
  { key: 'summary', label: 'Tác dụng' },
  { key: 'location', label: 'Vị trí & nhận dạng' },
  { key: 'usage', label: 'Cách sử dụng' },
  { key: 'inspection', label: 'Kiểm tra trước ca' },
  { key: 'safetyNote', label: 'Lưu ý an toàn' },
];

/**
 * W-04 tab Thông tin chỉ xem (Duy 18/12): kết quả sau khi sửa ở màn Quản lý — mã, nhóm, tên, thông số, chữ Tổng quan học viên đọc ở màn
 * Tìm hiểu xe.
 */
export function VehicleInfoView({ vehicle }: { vehicle: VehicleDetail }) {
  const noun = groupOf(vehicle) === 'VEHICLE' ? 'xe' : 'thiết bị';
  const uploaded = isUploaded(vehicle);
  const specs = vehicle.specifications ?? [];
  const overview = OVERVIEW.map((o) => ({ ...o, value: vehicle.overview?.[o.key]?.trim() ?? '' })).filter(
    (o) => o.value !== '',
  );
  return (
    <div className="grid gap-6">
      <dl
        className={cn(
          'grid gap-4 rounded-lg border border-border bg-muted/40 p-4 text-sm sm:grid-cols-2',
          uploaded ? 'lg:grid-cols-5' : 'lg:grid-cols-4',
        )}
      >
        <Item label={`Tên ${noun}`} value={vehicle.name} />
        <Item label={`Mã ${noun}`} value={vehicle.code} mono />
        <Item label={`Nhóm ${noun}`} value={vehicle.type?.name ?? '—'} />
        {/* Giáo trình gán ở trang Giáo trình (contract.67), cả xe / thiết bị tự thêm */}
        <Item label="Giáo trình" value={vehicle.syllabusCode ?? '—'} mono />
        {uploaded ? <Item label="Bộ phận" value={String(vehicle.components.length)} mono /> : null}
      </dl>

      <section aria-labelledby="specs-title" className="grid gap-2">
        <h3 id="specs-title" className="text-sm font-medium">
          Thông số kỹ thuật
        </h3>
        {specs.length > 0 ? (
          <dl className="m-0 grid overflow-hidden rounded-lg border border-border text-sm">
            {specs.map((s, i) => (
              <div
                key={i}
                className="grid gap-1 border-b border-border px-4 py-2.5 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
              >
                <dt className="text-muted-foreground">{s.label}</dt>
                <dd className="m-0">{s.value}</dd>
                <dd className="m-0 font-mono text-xs text-muted-foreground">{s.manualSection ?? ''}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">Chưa có thông số.</p>
        )}
      </section>

      <section aria-labelledby="overview-title" className="grid gap-2">
        <h3 id="overview-title" className="text-sm font-medium">
          Tổng quan ở màn Tìm hiểu xe
        </h3>
        {overview.length > 0 ? (
          <dl className="m-0 grid gap-3 text-sm">
            {overview.map((o) => (
              <div key={o.key} className="grid gap-0.5">
                <dt className="text-xs text-muted-foreground">{o.label}</dt>
                <dd className="m-0 whitespace-pre-line">{o.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">Chưa nhập, bản mô phỏng dùng chữ có sẵn.</p>
        )}
      </section>
    </div>
  );
}

function Item({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="grid gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={mono ? 'm-0 font-mono text-sm' : 'm-0 text-sm'}>{value}</dd>
    </div>
  );
}
