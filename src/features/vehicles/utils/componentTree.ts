import { MAX_DEPTH, type ComponentTreeItem, type VehicleComponent } from '../types';

/** Một dòng của cây bộ phận đã trải phẳng theo thứ tự hiện. */
export interface TreeRow {
  component: VehicleComponent;
  /** 1 = cấp trên cùng. */
  depth: number;
  childCount: number;
}

export type DropPosition = 'before' | 'inside' | 'after';

interface Node {
  id: string;
  children: Node[];
}

const byOrder = (a: VehicleComponent, b: VehicleComponent) =>
  a.displayOrder - b.displayOrder || a.name.localeCompare(b.name, 'vi');

/** Bộ phận trỏ tới cha không có (dữ liệu lệch) được coi là cấp 1 để không biến mất khỏi danh sách. */
function childrenOf(components: VehicleComponent[], parentId: string | null): VehicleComponent[] {
  const ids = new Set(components.map((c) => c.id));
  return components
    .filter((c) => (c.parentId && ids.has(c.parentId) ? c.parentId : null) === parentId)
    .sort(byOrder);
}

/** Trải cây thành các dòng, cha ngay trước con; nhánh trong `collapsed` bị gập. */
export function treeRows(
  components: VehicleComponent[],
  collapsed: ReadonlySet<string> = new Set(),
): TreeRow[] {
  const rows: TreeRow[] = [];
  const walk = (parentId: string | null, depth: number) => {
    for (const component of childrenOf(components, parentId)) {
      const childCount = childrenOf(components, component.id).length;
      rows.push({ component, depth, childCount });
      if (childCount > 0 && !collapsed.has(component.id)) walk(component.id, depth + 1);
    }
  };
  walk(null, 1);
  return rows;
}

function build(components: VehicleComponent[], parentId: string | null = null): Node[] {
  return childrenOf(components, parentId).map((c) => ({ id: c.id, children: build(components, c.id) }));
}

const height = (n: Node): number => 1 + Math.max(0, ...n.children.map(height));

/** Danh sách anh em chứa `id`, vị trí trong đó, cha và cấp. */
function locate(
  nodes: Node[],
  id: string,
  parent: Node | null = null,
  depth = 1,
): { siblings: Node[]; index: number; parent: Node | null; depth: number } | null {
  const index = nodes.findIndex((n) => n.id === id);
  if (index >= 0) return { siblings: nodes, index, parent, depth };
  for (const n of nodes) {
    const found = locate(n.children, id, n, depth + 1);
    if (found) return found;
  }
  return null;
}

/** Gửi đủ mọi bộ phận, đánh số lại theo thứ tự hiện (Backend thay trọn vị trí trong một lần). */
function toItems(nodes: Node[]): ComponentTreeItem[] {
  const items: ComponentTreeItem[] = [];
  const walk = (list: Node[], parentId: string | null) => {
    for (const n of list) {
      items.push({ componentId: n.id, parentId, displayOrder: items.length + 1 });
      walk(n.children, n.id);
    }
  };
  walk(nodes, null);
  return items;
}

/** Chuyển `id` tới trước / sau / vào trong `targetId`. null = không chuyển được (vào chính nhánh của nó, quá 3 cấp). */
export function moveComponent(
  components: VehicleComponent[],
  id: string,
  targetId: string,
  position: DropPosition,
): ComponentTreeItem[] | null {
  if (id === targetId) return null;
  const tree = build(components);
  const from = locate(tree, id);
  if (!from) return null;
  const [moving] = from.siblings.splice(from.index, 1);
  // đã rút nhánh ra khỏi cây: đích nằm trong nhánh đó thì không còn tìm thấy
  const to = moving && locate(tree, targetId);
  if (!moving || !to) return null;
  const depth = position === 'inside' ? to.depth + 1 : to.depth;
  if (depth + height(moving) - 1 > MAX_DEPTH) return null;
  if (position === 'inside') to.siblings[to.index]?.children.push(moving);
  else to.siblings.splice(position === 'before' ? to.index : to.index + 1, 0, moving);
  return toItems(tree);
}

export type StepDirection = 'up' | 'down' | 'in' | 'out';

/** Chuyển một nấc bằng nút / bàn phím: lên, xuống trong cùng cấp; vào trong bộ phận đứng trước; ra ngoài bộ phận cha. */
export function stepComponent(
  components: VehicleComponent[],
  id: string,
  direction: StepDirection,
): ComponentTreeItem[] | null {
  const at = locate(build(components), id);
  if (!at) return null;
  const previous = at.siblings[at.index - 1];
  const next = at.siblings[at.index + 1];
  switch (direction) {
    case 'up':
      return previous ? moveComponent(components, id, previous.id, 'before') : null;
    case 'down':
      return next ? moveComponent(components, id, next.id, 'after') : null;
    case 'in':
      return previous ? moveComponent(components, id, previous.id, 'inside') : null;
    case 'out':
      return at.parent ? moveComponent(components, id, at.parent.id, 'after') : null;
  }
}

/**
 * Bộ phận làm `c` bị ẩn với học viên: chính nó hoặc cấp cha gần nhất đang RETIRED; null = học viên thấy. Cùng luật Backend
 * `VehicleRules.ShownComponents` (contract.61, Duy 18/12).
 */
export function hiddenBy(
  components: readonly VehicleComponent[],
  c: VehicleComponent,
): VehicleComponent | null {
  const byId = new Map(components.map((x) => [x.id, x]));
  let at: VehicleComponent | undefined = c;
  for (let depth = 0; at && depth < MAX_DEPTH; depth++) {
    if (at.status === 'RETIRED') return at;
    at = at.parentId ? byId.get(at.parentId) : undefined;
  }
  return null;
}

/**
 * Bộ phận nhóm: không có mảnh riêng, chỉ gom bộ phận con (vd. Bánh xe gồm 4 bánh). Học viên bấm vào bộ phận con nên nhóm không có chấm,
 * không cần vị trí, chức năng (Hoàng 19/12). Cùng luật Backend `VehicleRules.IsGroup`, Unity `VehiclePart.IsGroup`.
 */
export function isGroup(components: readonly VehicleComponent[], c: VehicleComponent): boolean {
  return (c.nodes?.length ?? 0) === 0 && components.some((x) => x.parentId === c.id);
}

/** Id của bộ phận và mọi bộ phận con, cháu của nó (chọn bộ phận nhóm thì tô cả các bộ phận bên trong). */
export function withDescendants(components: readonly VehicleComponent[], id: string | null): Set<string> {
  const ids = new Set<string>(id ? [id] : []);
  for (let grew = true; grew;) {
    grew = false;
    for (const c of components)
      if (c.parentId && ids.has(c.parentId) && !ids.has(c.id)) {
        ids.add(c.id);
        grew = true;
      }
  }
  return ids;
}
