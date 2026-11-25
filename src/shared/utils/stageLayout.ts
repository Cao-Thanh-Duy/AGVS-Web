/**
 * Bố cục node map của W-08 bước 2. Mỗi giai đoạn là một khối cố định:
 *
 *   (●) Giai đoạn N ─────╮
 *    │                    ├─ [thẻ kịch bản]
 *    ├─ (bước)            │
 *    ├─ (sự cố)           ╰─ [điều kiện hoàn thành]
 *    ├─ (thời tiết)
 *    ╰─ (quy tắc)
 *
 * Ngang: các khối nối nhau theo trục ngang ở hàng tiêu đề. Dọc: khối xếp chồng, trục chạy dọc theo cột chấm.
 * Mọi số đo ở đây là toạ độ của khung vẽ (trước khi phóng), không phải pixel màn hình.
 */
export type Orientation = 'h' | 'v';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const DOT = 40;
export const HEAD = { w: 330, h: 48 };
export const PILL = { w: 176, h: 44, gap: 12 };
export const CARD = { w: 268, scenarioH: 176, conditionH: 156, gap: 24 };
export const PILL_COUNT = 4;

const TOP = HEAD.h + 28;
const PILL_X = DOT / 2 + 24;
const CARD_X = PILL_X + PILL.w + 64;

export const BLOCK = {
  w: CARD_X + CARD.w,
  h: TOP + CARD.scenarioH + CARD.gap + CARD.conditionH,
};
const GAP = { h: 96, v: 72 };
export const PLUS = 52;

export interface StageBox {
  origin: { x: number; y: number };
  head: Rect;
  pills: Rect[];
  scenario: Rect;
  condition: Rect;
}

export function stageBox(index: number, orientation: Orientation): StageBox {
  const ox = orientation === 'h' ? index * (BLOCK.w + GAP.h) : 0;
  const oy = orientation === 'v' ? index * (BLOCK.h + GAP.v) : 0;
  const pills = Array.from({ length: PILL_COUNT }, (_, i) => ({
    x: ox + PILL_X,
    y: oy + TOP + i * (PILL.h + PILL.gap),
    w: PILL.w,
    h: PILL.h,
  }));
  return {
    origin: { x: ox, y: oy },
    head: { x: ox, y: oy, w: HEAD.w, h: HEAD.h },
    pills,
    scenario: { x: ox + CARD_X, y: oy + TOP, w: CARD.w, h: CARD.scenarioH },
    condition: {
      x: ox + CARD_X,
      y: oy + TOP + CARD.scenarioH + CARD.gap,
      w: CARD.w,
      h: CARD.conditionH,
    },
  };
}

/** Nút "+" thêm giai đoạn: nối tiếp sau khối cuối. */
export function plusRect(count: number, orientation: Orientation): Rect {
  if (count === 0) return { x: 0, y: 0, w: PLUS, h: PLUS };
  if (orientation === 'h')
    return {
      x: count * (BLOCK.w + GAP.h) - GAP.h / 2 - PLUS / 2 + 24,
      y: (HEAD.h - PLUS) / 2,
      w: PLUS,
      h: PLUS,
    };
  return { x: (DOT - PLUS) / 2, y: count * (BLOCK.h + GAP.v) - 8, w: PLUS, h: PLUS };
}

export function contentSize(count: number, orientation: Orientation) {
  const plus = plusRect(count, orientation);
  if (count === 0) return { width: 360, height: PLUS };
  return orientation === 'h'
    ? { width: plus.x + plus.w, height: BLOCK.h }
    : { width: BLOCK.w, height: plus.y + plus.h };
}

const mid = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** Đường gấp khúc vuông góc, bo góc r. points là các đỉnh liên tiếp (chỉ đi ngang / dọc). */
export function elbow(points: { x: number; y: number }[], r = 14): string {
  const first = points[0];
  if (!first) return '';
  let d = `M${first.x} ${first.y}`;
  for (let i = 1; i < points.length; i += 1) {
    const p = points[i]!;
    const next = points[i + 1];
    if (!next) {
      d += ` L${p.x} ${p.y}`;
      break;
    }
    const prev = points[i - 1]!;
    const inLen = Math.hypot(p.x - prev.x, p.y - prev.y);
    const outLen = Math.hypot(next.x - p.x, next.y - p.y);
    const k = Math.min(r, inLen / 2, outLen / 2);
    const a = { x: p.x - Math.sign(p.x - prev.x) * k, y: p.y - Math.sign(p.y - prev.y) * k };
    const b = { x: p.x + Math.sign(next.x - p.x) * k, y: p.y + Math.sign(next.y - p.y) * k };
    d += ` L${a.x} ${a.y} Q${p.x} ${p.y} ${b.x} ${b.y}`;
  }
  return d;
}

/** Các nét nối bên trong một khối giai đoạn. */
export function stageEdges(box: StageBox): string[] {
  const dot = { x: box.head.x + DOT / 2, y: box.head.y + DOT / 2 + 4 };
  const pillMids = box.pills.map(mid);
  const lastPill = pillMids[pillMids.length - 1]!;
  const edges = [
    elbow([
      { x: dot.x, y: dot.y + DOT / 2 },
      { x: dot.x, y: lastPill.y },
      { x: box.pills[0]!.x, y: lastPill.y },
    ]),
  ];
  for (const p of pillMids.slice(0, -1)) edges.push(`M${dot.x} ${p.y} L${box.pills[0]!.x} ${p.y}`);
  const sc = mid(box.scenario);
  const co = mid(box.condition);
  const spine = box.scenario.x - 28;
  // trục của cụm thẻ đi xuống từ đáy tiêu đề
  edges.push(
    elbow([
      { x: spine, y: box.head.y + box.head.h },
      { x: spine, y: co.y },
      { x: box.condition.x, y: co.y },
    ]),
  );
  edges.push(`M${spine} ${sc.y} L${box.scenario.x} ${sc.y}`);
  return edges;
}

/** Nét nối giữa giai đoạn i và i + 1 (kèm mũi tên ở đầu cuối). */
export function linkEdge(from: StageBox, to: StageBox | null, plus: Rect, orientation: Orientation) {
  if (orientation === 'h') {
    const y = from.head.y + DOT / 2 + 4;
    const x1 = from.head.x + from.head.w + 12;
    const x2 = to ? to.head.x - 8 : plus.x - 6;
    // nét chạy dưới tiêu đề rồi vòng qua cụm thẻ, không cắt thẻ kịch bản
    return { d: `M${x1} ${y} L${x2} ${y}`, end: { x: x2, y, dir: 'right' as const } };
  }
  const x = from.head.x + DOT / 2;
  const y1 = from.pills[from.pills.length - 1]!.y + PILL.h / 2;
  const y2 = to ? to.head.y - 8 : plus.y - 6;
  return { d: `M${x} ${y1} L${x} ${y2}`, end: { x, y: y2, dir: 'down' as const } };
}
