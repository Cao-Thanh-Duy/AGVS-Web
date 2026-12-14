import type { SessionDetail } from '../types';

type Stage = SessionDetail['stages'][number];

/** Một dòng bảng "Điểm từng giai đoạn": giai đoạn đã làm, hoặc giai đoạn của bài học viên chưa làm tới (contract.44). */
export type StageRow =
  (Stage & { missing?: false }) | { missing: true; stageNumber: number; scenarioCode?: string | null };

/** Giai đoạn đã làm + giai đoạn chưa làm của phiên bản bài, theo số giai đoạn. Phiên cũ / không có plannedStages thì chỉ giai đoạn đã làm. */
export function stageRows(d: SessionDetail): StageRow[] {
  const done = new Set(d.stages.map((s) => s.stageNumber));
  const missing: StageRow[] = (d.plannedStages ?? [])
    .filter((p) => !done.has(p.stageNumber))
    .map((p) => ({ missing: true, stageNumber: p.stageNumber, scenarioCode: p.scenarioCode }));
  return [...d.stages.map((s) => ({ ...s, missing: false as const })), ...missing].sort(
    (a, b) => a.stageNumber - b.stageNumber,
  );
}

/** Trọng số của giai đoạn trong điểm bài (contract.52); phiên cũ / không có thì 1. */
export function stageWeight(d: SessionDetail, stageNumber: number): number {
  return d.plannedStages?.find((p) => p.stageNumber === stageNumber)?.weight ?? 1;
}

/** Hệ số nhóm lỗi khác 1 của phiên bản bài khi chấm lượt này (contract.52). */
export function changedGroupWeights(d: SessionDetail): [string, number][] {
  return Object.entries(d.groupWeights ?? {}).filter(([, w]) => w !== 1);
}

/** Số giai đoạn có lỗi mức Nguy hiểm (CRITICAL). */
export function criticalStages(d: SessionDetail): number[] {
  return d.stages
    .filter((s) => (s.violations ?? []).some((v) => v.severity === 'CRITICAL'))
    .map((s) => s.stageNumber);
}

/**
 * Giải thích điểm bài (contract.43, Lanh 08/12): có lỗi Nguy hiểm ở bất kỳ giai đoạn nào → cả bài 0 điểm; còn lại trung bình mọi
 * giai đoạn của phiên bản bài, giai đoạn chưa làm tính 0, có trọng số theo giai đoạn (contract.52). Chỉ ghi khi số khớp điểm máy chủ —
 * phiên chấm theo luật cũ không có ghi chú sai.
 */
export function scoreNote(d: SessionDetail): { note?: string; warn?: boolean } {
  if (d.score == null || d.mode === 'LEARN') return {};
  if (d.outcome === 'ABORTED') return d.score === 0 ? { note: 'Rời bài giữa chừng: 0 điểm' } : {};
  const critical = criticalStages(d);
  if (critical.length > 0) {
    return d.score === 0
      ? { note: `Lỗi Nguy hiểm ở giai đoạn ${critical.join(', ')}: cả bài 0 điểm`, warn: true }
      : {};
  }
  const rows = stageRows(d);
  if (rows.length < 2) return {};
  const weights = rows.map((r) => Math.max(1, stageWeight(d, r.stageNumber)));
  const total = weights.reduce((a, w) => a + w, 0);
  const sum = rows.reduce((acc, r, i) => acc + (r.missing ? 0 : r.score) * (weights[i] ?? 1), 0);
  // làm tròn như máy chủ (MidpointRounding.AwayFromZero, điểm không âm)
  if (Math.floor(sum / total + 0.5) !== d.score) return {};
  const missing = rows.filter((r) => r.missing).length;
  const weighted = weights.some((w) => w !== 1);
  return {
    note:
      (weighted ? `Trung bình có trọng số ${rows.length} giai đoạn` : `Trung bình ${rows.length} giai đoạn`) +
      (missing > 0 ? ` · ${missing} giai đoạn chưa làm tính 0` : ''),
  };
}
