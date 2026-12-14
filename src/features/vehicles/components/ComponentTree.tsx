import {
  ArrowDown,
  ArrowLeftToLine,
  ArrowRightToLine,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Plus,
} from 'lucide-react';
import { useMemo, useState, type DragEvent, type KeyboardEvent } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/shared/utils/cn';

import type { ComponentTreeItem, VehicleComponent } from '../types';
import {
  moveComponent,
  stepComponent,
  treeRows,
  type DropPosition,
  type StepDirection,
} from '../utils/componentTree';

const STEPS: { direction: StepDirection; label: string; icon: typeof ArrowUp }[] = [
  { direction: 'up', label: 'Lên trên', icon: ArrowUp },
  { direction: 'down', label: 'Xuống dưới', icon: ArrowDown },
  { direction: 'out', label: 'Ra ngoài một cấp', icon: ArrowLeftToLine },
  { direction: 'in', label: 'Vào trong bộ phận đứng trên', icon: ArrowRightToLine },
];

interface ComponentTreeProps {
  components: VehicleComponent[];
  selectedId: string | null;
  /** Bộ phận còn thiếu gì đó để đưa vào sử dụng → câu báo. */
  issues: ReadonlyMap<string, string>;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onMove: (items: ComponentTreeItem[]) => void;
}

/** Cây bộ phận: kéo thả hoặc dùng nút để xếp; mũi tên trái / phải gập, mở nhánh. */
export function ComponentTree({
  components,
  selectedId,
  issues,
  onSelect,
  onAdd,
  onMove,
}: ComponentTreeProps) {
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [dragging, setDragging] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ id: string; position: DropPosition } | null>(null);
  const rows = useMemo(() => treeRows(components, collapsed), [components, collapsed]);

  function toggle(id: string, open?: boolean) {
    setCollapsed((old) => {
      const next = new Set(old);
      if (open ?? next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /** Một phần tư trên / dưới của dòng là chèn trước / sau, giữa dòng là cho vào trong. */
  function positionAt(e: DragEvent<HTMLElement>): DropPosition {
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientY - r.top) / r.height;
    return ratio < 0.28 ? 'before' : ratio > 0.72 ? 'after' : 'inside';
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const row = rows[index];
    if (!row) return;
    const focusRow = (i: number) =>
      e.currentTarget.closest('[role=tree]')?.querySelectorAll<HTMLElement>('[role=treeitem]')[i]?.focus();
    if (e.key === 'ArrowDown') focusRow(index + 1);
    else if (e.key === 'ArrowUp') focusRow(index - 1);
    else if (e.key === 'ArrowRight' && row.childCount > 0) toggle(row.component.id, true);
    else if (e.key === 'ArrowLeft' && row.childCount > 0) toggle(row.component.id, false);
    else return;
    e.preventDefault();
  }

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
        <h2 className="text-sm font-semibold">
          Bộ phận <span className="font-mono text-muted-foreground">{components.length}</span>
        </h2>
        <Button size="sm" variant="outline" onClick={onAdd}>
          <Plus aria-hidden /> Thêm
        </Button>
      </div>
      <div className="flex gap-1 px-3 pb-2" role="toolbar" aria-label="Xếp bộ phận đang chọn">
        {STEPS.map(({ direction, label, icon: Icon }) => {
          const items = selectedId ? stepComponent(components, selectedId, direction) : null;
          return (
            <Button
              key={direction}
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label={label}
              title={label}
              disabled={!items}
              onClick={() => items && onMove(items)}
            >
              <Icon aria-hidden />
            </Button>
          );
        })}
      </div>
      {rows.length === 0 ? (
        <p className="px-4 pb-6 text-sm text-muted-foreground">
          Chưa có bộ phận. Bấm một mảnh trên model rồi chọn Tạo bộ phận, hoặc bấm Thêm.
        </p>
      ) : (
        <div role="tree" aria-label="Cây bộ phận" className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {rows.map(({ component: c, depth, childCount }, index) => {
            const selected = c.id === selectedId;
            const open = !collapsed.has(c.id);
            const issue = issues.get(c.id);
            const target = drop?.id === c.id ? drop.position : null;
            return (
              <div
                key={c.id}
                draggable
                onDragStart={(e) => {
                  setDragging(c.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', c.id); // Firefox chỉ bắt đầu kéo khi có dữ liệu
                }}
                onDragEnd={() => {
                  setDragging(null);
                  setDrop(null);
                }}
                onDragOver={(e) => {
                  if (!dragging) return;
                  const position = positionAt(e);
                  if (!moveComponent(components, dragging, c.id, position)) return setDrop(null);
                  e.preventDefault();
                  if (drop?.id !== c.id || drop.position !== position) setDrop({ id: c.id, position });
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const items = dragging && moveComponent(components, dragging, c.id, positionAt(e));
                  if (items) onMove(items);
                }}
                style={{ paddingLeft: `${(depth - 1) * 1.1}rem` }}
                className={cn(
                  'relative flex items-center rounded-xl',
                  dragging === c.id && 'opacity-40',
                  target === 'inside' && 'ring-2 ring-brand ring-inset',
                  target === 'before' &&
                    'before:absolute before:inset-x-1 before:-top-px before:h-0.5 before:bg-brand',
                  target === 'after' &&
                    'after:absolute after:inset-x-1 after:-bottom-px after:h-0.5 after:bg-brand',
                )}
              >
                {childCount > 0 ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={open ? `Gập ${c.name}` : `Mở ${c.name}`}
                    onClick={() => toggle(c.id)}
                    className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
                  >
                    {open ? (
                      <ChevronDown className="size-4" aria-hidden />
                    ) : (
                      <ChevronRight className="size-4" aria-hidden />
                    )}
                  </button>
                ) : (
                  <span className="size-6 shrink-0" />
                )}
                <button
                  type="button"
                  role="treeitem"
                  aria-level={depth}
                  aria-selected={selected}
                  aria-expanded={childCount > 0 ? open : undefined}
                  onClick={() => onSelect(c.id)}
                  onKeyDown={(e) => onKeyDown(e, index)}
                  className={cn(
                    'flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
                  )}
                >
                  <span
                    className={cn(
                      'min-w-0 flex-1 truncate',
                      c.status === 'RETIRED' && 'line-through opacity-60',
                    )}
                  >
                    {c.name}
                  </span>
                  {issue ? (
                    <CircleAlert
                      className={cn('size-4 shrink-0', selected ? '' : 'text-destructive')}
                      aria-label={issue}
                    />
                  ) : null}
                  <span
                    title="Số mảnh 3D"
                    className={cn(
                      'shrink-0 font-mono text-xs',
                      selected ? 'text-on-ink-muted' : 'text-muted-foreground',
                    )}
                  >
                    {c.nodes?.length ?? 0}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
