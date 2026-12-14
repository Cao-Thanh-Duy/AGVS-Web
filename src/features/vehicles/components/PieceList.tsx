import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/shared/utils/cn';

interface PieceListProps {
  /** Mảnh có hình mà chưa thuộc bộ phận nào. */
  pieces: string[];
  hasModel: boolean;
  focused: string | null;
  onFocus: (piece: string) => void;
}

/** Mảnh chưa gán: bấm để tìm trên model (mảnh nhỏ hoặc nằm trong khó bấm trúng). */
export function PieceList({ pieces, hasModel, focused, onFocus }: PieceListProps) {
  const [query, setQuery] = useState('');
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pieces.filter((p) => p.toLowerCase().includes(q));
  }, [pieces, query]);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
      <div className="grid gap-1">
        <h2 className="text-sm font-semibold">
          Mảnh chưa gán <span className="font-mono text-muted-foreground">{pieces.length}</span>
        </h2>
        <p className="text-xs text-muted-foreground">
          {!hasModel
            ? 'Tải model lên thì danh sách mảnh hiện ở đây.'
            : pieces.length === 0
              ? 'Mọi mảnh đã thuộc một bộ phận. Chọn bộ phận bên trái để sửa.'
              : 'Không bắt buộc gán hết: mảnh chưa gán vẫn hiện, học viên chỉ không bấm được.'}
        </p>
      </div>
      {pieces.length > 8 ? (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên mảnh"
            aria-label="Tìm tên mảnh"
            className="pl-9"
          />
        </div>
      ) : null}
      <ul className="m-0 min-h-0 flex-1 list-none overflow-y-auto p-0">
        {shown.map((p) => (
          <li key={p}>
            <button
              type="button"
              onClick={() => onFocus(p)}
              aria-pressed={p === focused}
              className={cn(
                'w-full cursor-pointer truncate rounded-xl px-3 py-2 text-left font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring',
                p === focused ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
              )}
            >
              {p}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
