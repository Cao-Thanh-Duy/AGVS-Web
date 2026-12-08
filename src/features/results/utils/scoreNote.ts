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

/** Số giai đoạn có lỗi mức Nguy hiểm (CRITICAL). */
export function criticalStages(d: SessionDetail): number[] {
  return d.stages
    .filter((s) => (s.violations ?? []).some((v) => v.severity === 'CRITICAL'))
    .map((s) => s.stageNumber);
}

/**
 * Giải thích điểm bài (contract.43, Lanh 08/12): có lỗi Nguy hiểm ở bất kỳ giai đoạn nào → cả bài 0 điểm; còn lại trung bình mọi
 * giai đoạn của phiên bản bài, giai đoạn chưa làm tính 0. Chỉ ghi khi số khớp điểm máy chủ — phiên chấm theo luật cũ không có ghi chú sai.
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
  const average = Math.round(rows.reduce((sum, r) => sum + (r.missing ? 0 : r.score), 0) / rows.length);
  if (average !== d.score) return {};
  const missing = rows.filter((r) => r.missing).length;
  return {
    note:
      `Trung bình ${rows.length} giai đoạn` + (missing > 0 ? ` · ${missing} giai đoạn chưa làm tính 0` : ''),
  };
}
