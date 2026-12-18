import {
  ArrowDown,
  ArrowLeftToLine,
  ArrowRightToLine,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CornerDownRight,
  Ellipsis,
  Eye,
  EyeOff,
  Play,
  Search,
} from 'lucide-react';
import { Fragment, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/shared/utils/cn';

import { MAX_DEPTH, type ComponentAction, type ComponentTreeItem, type VehicleComponent } from '../types';
import {
  hiddenBy,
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
const SEARCH_FROM = 8;

interface ComponentTreeProps {
  components: VehicleComponent[];
  selectedId: string | null;
  /** Bộ phận còn thiếu gì đó để đưa vào sử dụng → câu báo. */
  issues: ReadonlyMap<string, string>;
  /** Có thì hiện hoạt động ngay dưới bộ phận của nó. */
  actions: readonly ComponentAction[] | null;
  openActionId: string | null;
  /** Đang gõ tên bộ phận mới nằm trong `parentId` (null = cấp ngoài cùng). */
  naming: { parentId: string | null } | null;
  onNamed: (name: string | null) => void;
  onAddInside: (parentId: string) => void;
  onOpenAction: (action: ComponentAction) => void;
  onSelect: (id: string) => void;
  onMove: (items: ComponentTreeItem[]) => void;
  /** Bật / tắt hiện cho học viên (con mắt cạnh tên); không có thì không hiện nút. */
  onToggleShown?: (component: VehicleComponent, show: boolean) => void;
  /** Chỉ chọn, không kéo thả / menu (xe có sẵn: cây theo bản mô phỏng). */
  readOnly?: boolean;
  /** Số thứ tự trước tên, theo thứ tự cây (xe có sẵn: đúng thứ tự danh sách ở Tìm hiểu xe của bản mô phỏng). */
  numbered?: boolean;
}

/** Cây bộ phận: kéo thả để xếp, menu của dòng (nút ⋯, chuột phải) cho bàn phím; mũi tên trái / phải gập, mở nhánh. */
export function ComponentTree({
  components,
  selectedId,
  issues,
  actions,
  openActionId,
  naming,
  onNamed,
  onAddInside,
  onOpenAction,
  onSelect,
  onMove,
  onToggleShown,
  readOnly = false,
  numbered = false,
}: ComponentTreeProps) {
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [dragging, setDragging] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ id: string; position: DropPosition } | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  /** Menu đóng thì trả tiêu điểm về nút ⋯, làm ô gõ tên vừa mở mất tiêu điểm và tự đóng. */
  const keepFocus = useRef(false);
  const numberOf = useMemo(
    () => new Map(treeRows(components).map((r, i) => [r.component.id, i + 1])),
    [components],
  );
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return treeRows(components, collapsed);
    return treeRows(components).filter((r) => r.component.name.toLowerCase().includes(q));
  }, [components, collapsed, query]);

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

  const nameRow = (depth: number) => (
    <div style={{ paddingLeft: `${(depth - 1) * 1.1 + 1.5}rem` }} className="py-0.5">
      <NameInput label="Tên bộ phận mới" placeholder="Tên bộ phận, Enter để thêm" onDone={onNamed} />
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {components.length > SEARCH_FROM ? (
        <div className="relative mx-2 mb-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm bộ phận"
            aria-label="Tìm bộ phận"
            className="h-8 pl-8 text-xs"
          />
        </div>
      ) : null}
      {rows.length === 0 && !naming ? (
        <p className="px-4 py-2 text-sm text-muted-foreground">
          {query
            ? 'Không có bộ phận nào khớp.'
            : 'Chưa có bộ phận. Bấm một mảnh trên model rồi đặt tên, hoặc bấm Thêm bộ phận ở thanh công cụ.'}
        </p>
      ) : (
        <div role="tree" aria-label="Cây bộ phận" className="min-h-0 flex-1 overflow-y-auto px-2 pt-1 pb-3">
          {rows.map(({ component: c, depth, childCount }, index) => {
            const selected = c.id === selectedId;
            const open = !collapsed.has(c.id);
            const issue = issues.get(c.id);
            const target = drop?.id === c.id ? drop.position : null;
            const own = actions?.filter((a) => a.componentId === c.id) ?? [];
            const hidden = hiddenBy(components, c);
            return (
              <Fragment key={c.id}>
                <div
                  draggable={!readOnly}
                  onContextMenu={(e) => {
                    if (readOnly) return;
                    e.preventDefault();
                    setMenu(c.id);
                  }}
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
                  style={{ paddingLeft: `${(query ? 0 : depth - 1) * 1.1}rem` }}
                  className={cn(
                    'group relative flex items-center rounded-xl',
                    dragging === c.id && 'opacity-40',
                    target === 'inside' && 'ring-2 ring-brand ring-inset',
                    target === 'before' &&
                      'before:absolute before:inset-x-1 before:-top-px before:h-0.5 before:bg-brand',
                    target === 'after' &&
                      'after:absolute after:inset-x-1 after:-bottom-px after:h-0.5 after:bg-brand',
                  )}
                >
                  {childCount > 0 && !query ? (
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
                      'flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl py-1.5 pl-2.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      onToggleShown ? 'pr-14' : readOnly ? 'pr-2.5' : 'pr-8',
                      selected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
                    )}
                  >
                    {numbered ? (
                      <span
                        className={cn(
                          'w-5 shrink-0 text-right font-mono text-xs',
                          selected ? 'text-on-ink-muted' : 'text-muted-foreground',
                        )}
                      >
                        {numberOf.get(c.id)}
                      </span>
                    ) : null}
                    <span className={cn('min-w-0 flex-1 truncate', hidden && 'opacity-50')}>{c.name}</span>
                    {issue ? (
                      <span title={issue} className="shrink-0">
                        <CircleAlert
                          className={cn('size-4', selected ? '' : 'text-destructive')}
                          aria-label={issue}
                        />
                      </span>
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
                  {onToggleShown ? (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={hidden ? `Hiện ${c.name} cho học viên` : `Ẩn ${c.name} với học viên`}
                      title={
                        hidden
                          ? hidden.id === c.id
                            ? 'Đang ẩn với học viên. Bấm để hiện'
                            : `Đang ẩn theo ${hidden.name}. Bấm để hiện cả hai`
                          : 'Học viên đang thấy. Bấm để ẩn'
                      }
                      onClick={() => onToggleShown(c, Boolean(hidden))}
                      className={cn(
                        'absolute right-7 grid size-6 cursor-pointer place-items-center rounded-full outline-none',
                        selected ? 'text-primary-foreground' : 'text-muted-foreground hover:bg-muted',
                        !hidden && !selected && 'opacity-0 group-hover:opacity-100',
                      )}
                    >
                      {hidden ? (
                        <EyeOff className="size-4" aria-hidden />
                      ) : (
                        <Eye className="size-4" aria-hidden />
                      )}
                    </button>
                  ) : null}
                  {readOnly ? null : (
                    <DropdownMenu open={menu === c.id} onOpenChange={(on) => setMenu(on ? c.id : null)}>
                      <DropdownMenuTrigger
                        aria-label={`Việc khác với ${c.name}`}
                        className={cn(
                          'absolute right-1 grid size-6 cursor-pointer place-items-center rounded-full outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:opacity-100',
                          selected
                            ? 'text-primary-foreground'
                            : 'text-muted-foreground opacity-0 group-hover:opacity-100',
                        )}
                      >
                        <Ellipsis className="size-4" aria-hidden />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="start"
                        onCloseAutoFocus={(e) => {
                          if (keepFocus.current) e.preventDefault();
                          keepFocus.current = false;
                        }}
                      >
                        <DropdownMenuItem
                          disabled={depth >= MAX_DEPTH}
                          onSelect={() => {
                            keepFocus.current = true;
                            toggle(c.id, true);
                            onAddInside(c.id);
                          }}
                        >
                          <CornerDownRight aria-hidden /> Thêm bộ phận con
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {STEPS.map(({ direction, label, icon: Icon }) => {
                          const items = menu === c.id ? stepComponent(components, c.id, direction) : null;
                          return (
                            <DropdownMenuItem
                              key={direction}
                              disabled={!items}
                              onSelect={() => items && onMove(items)}
                            >
                              <Icon aria-hidden /> {label}
                            </DropdownMenuItem>
                          );
                        })}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
                {own.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onOpenAction(a)}
                    aria-pressed={a.id === openActionId}
                    style={{ marginLeft: `${depth * 1.1 + 0.7}rem` }}
                    className={cn(
                      'flex w-[calc(100%-2rem)] min-w-0 cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      a.id === openActionId
                        ? 'bg-muted font-semibold'
                        : 'text-muted-foreground hover:bg-muted',
                    )}
                  >
                    <Play className="size-3 shrink-0" aria-hidden />
                    <span className={cn('min-w-0 flex-1 truncate', a.status === 'RETIRED' && 'line-through')}>
                      {a.title}
                    </span>
                  </button>
                ))}
                {naming?.parentId === c.id ? nameRow(depth + 1) : null}
              </Fragment>
            );
          })}
          {naming && naming.parentId === null ? nameRow(1) : null}
        </div>
      )}
    </div>
  );
}

/** Ô gõ tên tại chỗ: Enter hoặc bấm ra ngoài là thêm, Esc hoặc để trống là thôi. */
export function NameInput({
  label,
  placeholder,
  onDone,
}: {
  label: string;
  placeholder: string;
  onDone: (name: string | null) => void;
}) {
  const [name, setName] = useState('');
  return (
    <Input
      autoFocus
      value={name}
      maxLength={100}
      aria-label={label}
      placeholder={placeholder}
      autoComplete="off"
      className="h-8 text-sm"
      onChange={(e) => setName(e.target.value)}
      onBlur={() => onDone(name.trim() || null)}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Enter') e.currentTarget.blur();
        else if (e.key === 'Escape') onDone(null);
      }}
    />
  );
}
