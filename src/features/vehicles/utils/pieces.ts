import type { VehicleComponent, VehicleModel } from '../types';

export interface PieceOwner {
  componentId: string;
  /** false: mảnh tự thuộc theo mảnh cha (cha đã gán), chưa được gán riêng. */
  explicit: boolean;
}

/**
 * Mảnh nào thuộc bộ phận nào. Mảnh chưa gán mà nằm trong một mảnh đã gán thì tính theo mảnh cha gần nhất — bản mô phỏng cũng dò
 * ngược lên cha khi học viên nhắm vào một mảnh.
 */
export function pieceOwners(
  nodes: VehicleModel['nodes'],
  components: VehicleComponent[],
): Map<string, PieceOwner> {
  const explicit = new Map<string, string>();
  for (const c of components) for (const n of c.nodes ?? []) explicit.set(n, c.id);
  const parents = new Map(nodes.map((n) => [n.name, n.parent ?? null]));
  const result = new Map<string, PieceOwner>();
  for (const { name } of nodes) {
    let at: string | null | undefined = name;
    // số mảnh có hạn nên vòng lặp chắc chắn dừng kể cả khi dữ liệu cha con lệch
    for (let i = 0; at && i <= nodes.length; i++) {
      const componentId = explicit.get(at);
      if (componentId) {
        result.set(name, { componentId, explicit: at === name });
        break;
      }
      at = parents.get(at);
    }
  }
  return result;
}

/** Gợi ý mã từ tên: "Moóc hàng có mái che" → "MOOC_HANG_CO_MAI_CHE" (tối đa 32 ký tự). */
export function suggestCode(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32)
    .replace(/_+$/, '');
}
