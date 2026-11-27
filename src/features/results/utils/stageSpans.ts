import type { SessionDetail } from '../types';

/** Khoảng thời gian (giây kể từ đầu phiên) của một giai đoạn trên đường chạy. */
export interface StageSpan {
  stageNumber: number;
  scenarioCode: string | null;
  from: number;
  to: number;
}

/**
 * Ước lượng khoảng thời gian từng giai đoạn để tô đường chạy (Duy 28/11). Bản ghi phiên không có lúc bắt đầu giai đoạn
 * (Unity chỉ gửi thời điểm bước / lỗi, tính từ đầu phiên) nên giai đoạn kết thúc ở bước / lỗi cuối cùng của nó, giai
 * đoạn sau bắt đầu từ đó; giai đoạn cuối tới hết đường chạy. Giai đoạn không có mốc nào thì gộp vào giai đoạn kế.
 */
export function stageSpans(stages: SessionDetail['stages'], endSec: number): StageSpan[] {
  const sorted = [...stages].sort((a, b) => a.stageNumber - b.stageNumber);
  const lastEvent = sorted.map((s) => {
    const times = [
      ...s.steps.map((st) => st.performedAtSec).filter((t): t is number => t != null),
      ...(s.violations ?? []).map((v) => v.atSec),
    ];
    return times.length ? Math.max(...times) : null;
  });

  const spans: StageSpan[] = [];
  let from = 0;
  sorted.forEach((s, i) => {
    const isLast = i === sorted.length - 1;
    const end = isLast ? Math.max(endSec, from) : lastEvent[i];
    if (end == null || end < from) return; // không có mốc: phần đường của nó thuộc giai đoạn kế
    spans.push({ stageNumber: s.stageNumber, scenarioCode: s.scenarioCode ?? null, from, to: end });
    from = end;
  });
  return spans;
}
