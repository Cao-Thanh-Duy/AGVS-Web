import { ChevronDown, ChevronRight, ListOrdered, Play, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/shared/utils/cn';

import type { ComponentAction, VehicleComponent } from '../types';
import { actionDuration } from '../utils/actionTimeline';
import { treeRows } from '../utils/componentTree';

const SEARCH_FROM = 8;

const seconds = (s: number) =>
  `${s.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} giây`;

interface ActionOutlineProps {
  components: VehicleComponent[];
  actions: readonly ComponentAction[];
  openActionId: string | null;
  selectedId: string | null;
  /** Model theo quy ước (có clip): không thêm hoạt động trên Web nên không cần danh sách bộ phận chưa có hoạt động. */
  canAdd: boolean;
  onOpenAction: (action: ComponentAction) => void;
  onSelect: (componentId: string) => void;
}

/**
 * Chế độ Hoạt động (Hoàng 19/12: cây bộ phận + con mắt + số mảnh + hoạt động lồng nhau quá rối): chỉ liệt kê hoạt động, gom theo bộ phận
 * (thứ tự cây, tên kèm đường dẫn cha); bộ phận chưa có hoạt động gập ở cuối để chọn rồi thêm hoạt động.
 */
export function ActionOutline({
  components,
  actions,
  openActionId,
  selectedId,
  canAdd,
  onOpenAction,
  onSelect,
}: ActionOutlineProps) {
  const [query, setQuery] = useState('');
  const [showEmpty, setShowEmpty] = useState(false);

  const { groups, empty } = useMemo(() => {
    const byId = new Map(components.map((c) => [c.id, c]));
    const path = (c: VehicleComponent) => {
      const names: string[] = [];
      for (
        let p = c.parentId ? byId.get(c.parentId) : undefined;
        p;
        p = p.parentId ? byId.get(p.parentId) : undefined
      )
        names.unshift(p.name);
      return names.join(' › ');
    };
    const q = query.trim().toLowerCase();
    const groups: { component: VehicleComponent; path: string; actions: ComponentAction[] }[] = [];
    const empty: VehicleComponent[] = [];
    for (const { component } of treeRows(components)) {
      const own = actions.filter((a) => a.componentId === component.id);
      if (own.length === 0) {
        empty.push(component);
        continue;
      }
      const hit = !q || component.name.toLowerCase().includes(q);
      const shown = hit ? own : own.filter((a) => a.title.toLowerCase().includes(q));
      if (shown.length > 0) groups.push({ component, path: path(component), actions: shown });
    }
    return { groups, empty };
  }, [components, actions, query]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {actions.length > SEARCH_FROM ? (
        <div className="relative mx-2 mb-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm hoạt động"
            aria-label="Tìm hoạt động"
            className="h-8 pl-8 text-xs"
          />
        </div>
      ) : null}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pt-1 pb-3">
        {actions.length === 0 ? (
          <p className="px-2 py-2 text-sm text-muted-foreground">
            Chưa có hoạt động.{' '}
            {canAdd
              ? 'Chọn một bộ phận ở dưới rồi bấm Thêm hoạt động.'
              : 'Lấy cấu trúc từ model ở hộp Model.'}
          </p>
        ) : groups.length === 0 ? (
          <p className="px-2 py-2 text-sm text-muted-foreground">Không có hoạt động nào khớp.</p>
        ) : (
          <ul className="m-0 grid list-none gap-3 p-0">
            {groups.map(({ component: c, path, actions: own }) => (
              <li key={c.id} className="grid gap-1">
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  className={cn(
                    'cursor-pointer truncate rounded-lg px-2 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
                    c.id === selectedId && !openActionId && 'text-foreground',
                  )}
                  title={path ? `${path} › ${c.name}` : c.name}
                >
                  {path ? <span className="font-normal normal-case">{path} › </span> : null}
                  {c.name}
                </button>
                {own.map((a) => {
                  const open = a.id === openActionId;
                  const retired = a.status === 'RETIRED';
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onOpenAction(a)}
                      aria-pressed={open}
                      className={cn(
                        'flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-xl px-2 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        open ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
                      )}
                    >
                      <span
                        className={cn(
                          'grid size-7 shrink-0 place-items-center rounded-full',
                          open ? 'bg-primary-foreground/15' : 'bg-muted',
                        )}
                        aria-hidden
                      >
                        {canAdd ? <Play className="size-3.5" /> : <ListOrdered className="size-3.5" />}
                      </span>
                      <span className="grid min-w-0 flex-1">
                        <span className={cn('truncate text-sm', retired && 'line-through opacity-60')}>
                          {a.title}
                        </span>
                        <span className={cn('text-xs', open ? 'text-on-ink-muted' : 'text-muted-foreground')}>
                          {a.steps.length} bước · {seconds(actionDuration(a.steps))}
                          {retired ? ' · ngừng dùng' : ''}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </li>
            ))}
          </ul>
        )}

        {canAdd && empty.length > 0 && !query ? (
          <div className="mt-4 border-t border-border pt-2">
            <button
              type="button"
              onClick={() => setShowEmpty((v) => !v)}
              className="flex w-full cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
              aria-expanded={showEmpty}
            >
              {showEmpty ? (
                <ChevronDown className="size-3.5" aria-hidden />
              ) : (
                <ChevronRight className="size-3.5" aria-hidden />
              )}
              Bộ phận chưa có hoạt động · {empty.length}
            </button>
            {showEmpty ? (
              <ul className="m-0 grid list-none gap-0.5 p-0 pt-1">
                {empty.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(c.id)}
                      className={cn(
                        'w-full cursor-pointer truncate rounded-lg px-3 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
                        c.id === selectedId && 'bg-muted font-medium',
                      )}
                    >
                      {c.name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
