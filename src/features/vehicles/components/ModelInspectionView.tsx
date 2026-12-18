import { CircleAlert, Clapperboard, LoaderCircle, TriangleAlert } from 'lucide-react';

import { formatBytes } from '@/shared/utils/format';

import type { ModelInspection, VehiclePart } from '../types';

/** Nhãn loại bộ phận, cùng bảng `GlbReader.PartKinds` của Backend. */
const KIND_LABELS: Record<VehiclePart['kind'], string> = {
  door: 'Cửa',
  lever: 'Cần, tay gạt',
  pin: 'Chốt',
  light: 'Đèn',
  wheel: 'Bánh xe',
  group: 'Nhóm',
  static: 'Cố định',
};

const seconds = (s: number) =>
  `${s.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;

/** Cha trước con; bộ phận trỏ tới cha không có thì coi như cấp 1 để không biến mất. */
function ordered(parts: readonly VehiclePart[]): { part: VehiclePart; depth: number }[] {
  const codes = new Set(parts.map((p) => p.code));
  const rows: { part: VehiclePart; depth: number }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const p of parts)
      if ((p.parentCode && codes.has(p.parentCode) ? p.parentCode : null) === parent) {
        rows.push({ part: p, depth });
        if (depth < 6) walk(p.code, depth + 1);
      }
  };
  walk(null, 0);
  return rows;
}

interface ModelInspectionViewProps {
  pending: boolean;
  result: ModelInspection | null;
  /** Lời gọi đọc thử hỏng (mạng, máy chủ): vẫn tạo được, máy chủ kiểm lại lúc tải lên. */
  failure: string | null;
}

/**
 * Cấu trúc model đọc thử ngay khi chọn file (Duy 18/12, contract.62): số liệu, cây bộ phận P_ kèm loại và clip, lỗi chặn tải lên, cảnh báo.
 */
export function ModelInspectionView({ pending, result, failure }: ModelInspectionViewProps) {
  if (pending)
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
        <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang đọc cấu trúc model…
      </p>
    );
  if (failure)
    return (
      <p className="flex gap-2 rounded-2xl bg-muted/60 p-3 text-xs text-muted-foreground" role="status">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>Chưa đọc thử được file ({failure}). Bạn vẫn tạo được, máy chủ kiểm lại khi tải model lên.</span>
      </p>
    );
  if (!result) return null;

  const rows = ordered(result.parts);
  const clipped = result.parts.filter((p) => p.clip).length;
  return (
    <section aria-label="Cấu trúc model" className="grid gap-3 rounded-2xl border border-border p-3">
      <p className="text-xs text-muted-foreground">
        {formatBytes(result.sizeBytes)} · {result.triangleCount.toLocaleString('vi-VN')} tam giác ·{' '}
        {result.meshCount} mảnh
        {result.parts.length > 0 ? ` · ${result.parts.length} bộ phận · ${clipped} có chuyển động` : ''}
      </p>

      {result.errors.length > 0 ? (
        <div role="alert" className="grid gap-1.5">
          <p className="flex items-center gap-1.5 text-sm font-medium text-destructive">
            <CircleAlert className="size-4" aria-hidden /> Model này chưa tải lên được
          </p>
          <ul className="m-0 grid list-disc gap-1 pl-5 text-xs text-destructive">
            {result.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      ) : rows.length > 0 ? (
        <div className="grid gap-1.5">
          <p className="text-sm font-medium">Bộ phận lấy từ model</p>
          <ul className="m-0 grid max-h-56 list-none lg:max-h-80 gap-0.5 overflow-y-auto p-0 text-sm">
            {rows.map(({ part, depth }) => (
              <li
                key={part.code}
                style={{ paddingLeft: `${depth * 1.1}rem` }}
                className="flex min-w-0 items-center gap-2 py-0.5"
              >
                <span className="min-w-0 flex-1 truncate">{part.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{KIND_LABELS[part.kind]}</span>
                {part.clip ? (
                  <span
                    title={`Clip ${part.clip.name}`}
                    className="flex shrink-0 items-center gap-1 font-mono text-xs text-muted-foreground"
                  >
                    <Clapperboard className="size-3.5" aria-label="Có clip" />
                    {seconds(part.clip.durationSec)}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            Tạo xong sẽ tự lấy các bộ phận này kèm hoạt động nháp. Bộ phận ẩn sẵn với học viên, bạn bật bộ
            phận muốn cho xem rồi điền vị trí, chức năng.
          </p>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Model chưa chia bộ phận theo quy ước (node P_). Tạo xong bạn tự thêm bộ phận và gán mảnh. Muốn có
          sẵn bộ phận và chuyển động, dựng theo bộ mẫu Blender ở hộp Model.
        </p>
      )}

      {result.warnings.length > 0 ? (
        <ul className="m-0 grid list-none gap-1 p-0 text-xs text-muted-foreground">
          {result.warnings.map((w) => (
            <li key={w} className="flex gap-1.5">
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {w}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
