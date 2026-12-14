import { CornerDownRight, Plus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';

import type { VehicleComponent } from '../types';
import { treeRows } from '../utils/componentTree';

interface PieceMenuProps {
  piece: string;
  /** Chỗ vừa bấm (điểm ảnh trong khung model); null khi chọn từ danh sách. */
  at: { x: number; y: number } | null;
  components: VehicleComponent[];
  selected: VehicleComponent | null;
  busy: boolean;
  /** Đang sử dụng thì bộ phận mới phải đủ chữ ngay, tên thôi chưa đủ: mở hộp đầy đủ. */
  needsDetails: boolean;
  onAssign: (componentId: string) => void;
  onCreate: (name: string) => void;
  onOpenDetails: () => void;
  onClose: () => void;
}

/** Menu ngay cạnh mảnh vừa bấm: gán vào bộ phận có sẵn hoặc đặt tên là thành bộ phận mới. */
export function PieceMenu({
  piece,
  at,
  components,
  selected,
  busy,
  needsDetails,
  onAssign,
  onCreate,
  onOpenDetails,
  onClose,
}: PieceMenuProps) {
  const [name, setName] = useState('');
  const others = treeRows(components).filter((r) => r.component.id !== selected?.id);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (name.trim()) onCreate(name.trim());
  }

  return (
    <div
      role="group"
      aria-label={`Mảnh ${piece}`}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      style={{
        left: `clamp(0.5rem, ${at ? `${at.x + 12}px` : '58%'}, calc(100% - 17.5rem))`,
        top: `clamp(0.5rem, ${at ? `${at.y + 12}px` : '50%'}, calc(100% - 12.5rem))`,
      }}
      className="absolute z-10 grid w-68 gap-2 rounded-2xl border border-border bg-card p-3 text-sm shadow-lg"
    >
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate font-mono text-xs" title={piece}>
          {piece}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="grid size-6 cursor-pointer place-items-center rounded-full hover:bg-muted"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      </div>
      {selected ? (
        <Button size="sm" variant="outline" className="justify-start" onClick={() => onAssign(selected.id)}>
          <CornerDownRight aria-hidden /> <span className="truncate">Gán vào {selected.name}</span>
        </Button>
      ) : null}
      {others.length > 0 ? (
        <NativeSelect
          aria-label="Gán vào bộ phận khác"
          value=""
          onChange={(e) => e.target.value && onAssign(e.target.value)}
        >
          <option value="">{selected ? 'Gán vào bộ phận khác…' : 'Gán vào bộ phận…'}</option>
          {others.map(({ component: c, depth }) => (
            <option key={c.id} value={c.id}>
              {`${'– '.repeat(depth - 1)}${c.name}`}
            </option>
          ))}
        </NativeSelect>
      ) : null}
      {needsDetails ? (
        <Button size="sm" onClick={onOpenDetails}>
          <Plus aria-hidden /> Tạo bộ phận mới
        </Button>
      ) : (
        <form onSubmit={submit} className="flex gap-1.5">
          <Input
            value={name}
            maxLength={100}
            aria-label="Tên bộ phận mới"
            placeholder="Tên bộ phận mới"
            autoComplete="off"
            className="h-9 min-w-0 flex-1"
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" size="sm" className="h-9" disabled={!name.trim() || busy}>
            <Plus aria-hidden /> Tạo
          </Button>
        </form>
      )}
    </div>
  );
}
