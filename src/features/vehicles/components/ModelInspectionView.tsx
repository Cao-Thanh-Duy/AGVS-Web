import {
  Box,
  CircleAlert,
  CircleDot,
  Clapperboard,
  DoorOpen,
  FileWarning,
  Image,
  Layers,
  Lightbulb,
  LoaderCircle,
  Pin,
  SlidersHorizontal,
  Tag,
  Triangle,
  TriangleAlert,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

import { cn } from '@/shared/utils/cn';
import { formatBytes } from '@/shared/utils/format';

import type { ModelInspection, VehiclePart } from '../types';

/** Nhãn loại bộ phận, cùng bảng `GlbReader.PartKinds` của Backend. */
const KINDS: Record<VehiclePart['kind'], { label: string; icon: LucideIcon }> = {
  door: { label: 'Cửa', icon: DoorOpen },
  lever: { label: 'Cần, tay gạt', icon: SlidersHorizontal },
  pin: { label: 'Chốt', icon: Pin },
  light: { label: 'Đèn', icon: Lightbulb },
  wheel: { label: 'Bánh xe', icon: CircleDot },
  group: { label: 'Nhóm', icon: Layers },
  static: { label: 'Cố định', icon: Box },
};

const seconds = (s: number) =>
  `${s.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;

interface Node {
  part: VehiclePart;
  /** Số thứ tự theo cấp: 1, 1.2, 1.2.3 */
  number: string;
  children: Node[];
}

/** Cha trước con; bộ phận trỏ tới cha không có thì coi như cấp 1 để không biến mất. */
function tree(parts: readonly VehiclePart[]): Node[] {
  const codes = new Set(parts.map((p) => p.code));
  const build = (parent: string | null, prefix: string, depth: number): Node[] =>
    parts
      .filter((p) => (p.parentCode && codes.has(p.parentCode) ? p.parentCode : null) === parent)
      .map((p, i) => {
        const number = prefix ? `${prefix}.${i + 1}` : String(i + 1);
        return { part: p, number, children: depth < 6 ? build(p.code, number, depth + 1) : [] };
      });
  return build(null, '', 0);
}

interface ErrorGroup {
  key: string;
  title: string;
  short: string;
  icon: LucideIcon;
  fix: string;
  test: RegExp;
}

/**
 * Nhóm lỗi để Training Manager biết ngay hỏng ở đâu (Hoàng 19/12). Câu lỗi do máy chủ viết (`GlbReader`), nhận theo từ khoá;
 * máy chủ đổi câu thì sửa ở đây. Thứ tự = thứ tự kiểm (nhóm đầu khớp thì lấy).
 */
const ERROR_GROUPS: ErrorGroup[] = [
  {
    key: 'file',
    title: 'Lỗi định dạng file',
    short: 'định dạng file',
    icon: FileWarning,
    fix: 'Xuất lại từ Blender dạng glTF Binary (.glb), hoặc chạy kiem_tra.py trong bộ dựng model để xuất đúng cài đặt.',
    test: /GLB|glTF|phần mở rộng|file bên ngoài|bị hỏng|cảnh \(scene\)/i,
  },
  {
    key: 'name',
    title: 'Lỗi đặt tên bộ phận',
    short: 'tên bộ phận',
    icon: Tag,
    fix: 'Đổi tên Empty P_<mã> trong Blender: mã chỉ chữ thường không dấu, số, gạch dưới, 2 – 32 ký tự, không trùng. Mỗi mảnh cần tên riêng.',
    test: /mã chỉ gồm|trùng mã|tên mảnh|mảnh không tên|Trùng tên|không tên/i,
  },
  {
    key: 'clip',
    title: 'Lỗi clip chuyển động',
    short: 'clip chuyển động',
    icon: Clapperboard,
    fix: 'Mỗi cửa, cần, chốt cần một action tên đúng mã bộ phận; khoá đầu ở khung 0, chỉ đặt khoá trên Empty của bộ phận đó.',
    test: /clip|animation|action/i,
  },
  {
    key: 'structure',
    title: 'Lỗi cấu trúc bộ phận',
    short: 'cấu trúc bộ phận',
    icon: Workflow,
    fix: 'Kiểm tra Custom Property agvs (loại, trục bánh xe) và cây bộ phận tối đa 3 cấp.',
    test: /loại|cấp|agvs|axis|trục/i,
  },
  {
    key: 'image',
    title: 'Lỗi ảnh (texture)',
    short: 'ảnh',
    icon: Image,
    fix: 'Ảnh phải PNG hoặc JPEG, tối đa 2048 × 2048. Trong Blender chọn ảnh, Image → Resize, xuất với Images: Automatic.',
    test: /Ảnh|WebP|PNG|JPEG/i,
  },
  {
    key: 'size',
    title: 'Model quá nặng',
    short: 'dung lượng',
    icon: Triangle,
    fix: 'Giảm lưới (modifier Decimate) hoặc thu nhỏ ảnh: tối đa 400.000 tam giác, 5.000 node, 50 MB.',
    test: /tam giác|MB|tối đa|hình khối/i,
  },
];
const OTHER_GROUP: ErrorGroup = {
  key: 'other',
  title: 'Lỗi khác',
  short: 'khác',
  icon: CircleAlert,
  fix: 'Xem câu báo, sửa trong Blender rồi xuất lại.',
  test: /./,
};

function groupErrors(errors: readonly string[]) {
  const groups = new Map<string, { group: ErrorGroup; items: string[] }>();
  for (const e of errors) {
    const group = ERROR_GROUPS.find((g) => g.test.test(e)) ?? OTHER_GROUP;
    const slot = groups.get(group.key) ?? { group, items: [] };
    slot.items.push(e);
    groups.set(group.key, slot);
  }
  return [...groups.values()];
}

/** "P_Cua-Trai: mã chỉ…" → đối tượng in đậm, phần còn lại là lý do. */
function splitError(e: string): { subject: string | null; reason: string } {
  const i = e.indexOf(': ');
  return i > 0 && i < 60 ? { subject: e.slice(0, i), reason: e.slice(i + 2) } : { subject: null, reason: e };
}

interface ModelInspectionViewProps {
  pending: boolean;
  result: ModelInspection | null;
  /** Lời gọi đọc thử hỏng (mạng, máy chủ): vẫn tạo được, máy chủ kiểm lại lúc tải lên. */
  failure: string | null;
}

/**
 * Cấu trúc model đọc thử ngay khi chọn file (Duy 18/12, contract.62): số liệu, cây bộ phận P_ đánh số theo cấp kèm loại và clip,
 * lỗi chặn tải lên gom theo nhóm (dòng tóm tắt to, chi tiết bên dưới — Hoàng 19/12), cảnh báo.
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

  const nodes = tree(result.parts);
  const clipped = result.parts.filter((p) => p.clip).length;
  const stats = [
    formatBytes(result.sizeBytes),
    `${result.triangleCount.toLocaleString('vi-VN')} tam giác`,
    `${result.meshCount.toLocaleString('vi-VN')} mảnh`,
    ...(result.parts.length > 0 ? [`${result.parts.length} bộ phận`, `${clipped} có chuyển động`] : []),
  ];
  return (
    <section aria-label="Cấu trúc model" className="grid gap-3 rounded-2xl border border-border p-3">
      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {stats.map((s) => (
          <li key={s} className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
            {s}
          </li>
        ))}
      </ul>

      {result.errors.length > 0 ? (
        <ErrorReport errors={result.errors} />
      ) : nodes.length > 0 ? (
        <div className="grid gap-2">
          <p className="flex items-baseline justify-between gap-2 text-sm font-medium">
            Bộ phận lấy từ model
            <span className="text-xs font-normal text-muted-foreground">Số thứ tự theo cấp</span>
          </p>
          <ol className="m-0 grid max-h-64 list-none gap-1 overflow-y-auto rounded-xl bg-muted/40 p-2 lg:max-h-96">
            {nodes.map((n) => (
              <PartRow key={n.part.code} node={n} depth={0} />
            ))}
          </ol>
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

function PartRow({ node, depth }: { node: Node; depth: number }) {
  const { part, number, children } = node;
  const kind = KINDS[part.kind];
  const Icon = kind.icon;
  const group = part.kind === 'group';
  return (
    <li className="grid gap-1">
      <div
        className={cn(
          'flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5',
          depth === 0 ? 'bg-card shadow-xs' : 'bg-card/60',
        )}
      >
        <span className="min-w-8 shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-center font-mono text-xs text-muted-foreground">
          {number}
        </span>
        <span
          className={cn(
            'grid size-6 shrink-0 place-items-center rounded-full',
            group ? 'bg-brand/15 text-brand' : 'bg-muted text-foreground',
          )}
          aria-hidden
        >
          <Icon className="size-3.5" />
        </span>
        <span
          className={cn('min-w-0 flex-1 truncate text-sm', group && 'font-semibold')}
          title={`P_${part.code}`}
        >
          {part.name}
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {kind.label}
          {group && children.length > 0 ? ` · ${children.length}` : ''}
        </span>
        {part.clip ? (
          <span
            title={`Clip ${part.clip.name}`}
            className="flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground"
          >
            <Clapperboard className="size-3.5" aria-label="Có clip" />
            {seconds(part.clip.durationSec)}
          </span>
        ) : null}
      </div>
      {children.length > 0 ? (
        <ol className="m-0 ml-4 grid list-none gap-1 border-l-2 border-border py-0 pr-0 pl-2">
          {children.map((c) => (
            <PartRow key={c.part.code} node={c} depth={depth + 1} />
          ))}
        </ol>
      ) : null}
    </li>
  );
}

function ErrorReport({ errors }: { errors: readonly string[] }) {
  const groups = groupErrors(errors);
  const headline =
    groups.length === 1
      ? groups[0]!.group.title
      : `Model có ${groups.length} nhóm lỗi: ${groups.map((g) => g.group.short).join(', ')}`;
  return (
    <div
      role="alert"
      className="grid overflow-hidden rounded-xl border border-destructive/40 bg-destructive/5"
    >
      <div className="flex items-start gap-3 border-b border-destructive/20 bg-destructive/10 px-4 py-3">
        <CircleAlert className="mt-0.5 size-6 shrink-0 text-destructive" aria-hidden />
        <div className="grid gap-0.5">
          <p className="text-base font-semibold text-destructive">{headline}</p>
          <p className="text-xs text-muted-foreground">
            Model này chưa tải lên được · {errors.length} lỗi cần sửa trong Blender rồi xuất lại.
          </p>
        </div>
      </div>
      <div className="grid gap-4 p-4">
        {groups.map(({ group, items }) => {
          const Icon = group.icon;
          return (
            <section key={group.key} className="grid gap-2">
              <p className="flex items-center gap-2 text-sm font-medium">
                <Icon className="size-4 text-destructive" aria-hidden />
                {group.title}
                <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-xs text-destructive">
                  {items.length}
                </span>
              </p>
              <ul className="m-0 grid list-none gap-1.5 p-0">
                {items.map((e) => {
                  const { subject, reason } = splitError(e);
                  return (
                    <li key={e} className="rounded-lg border border-border bg-card px-3 py-2 text-xs">
                      {subject ? (
                        <span className="mr-1.5 font-mono font-semibold text-foreground">{subject}</span>
                      ) : null}
                      <span className="text-muted-foreground">{reason}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Cách sửa:</span> {group.fix}
              </p>
            </section>
          );
        })}
      </div>
    </div>
  );
}
