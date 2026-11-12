import { TIME_OF_DAY_LABELS, type ExerciseVersion } from '../types';

export interface Change {
  label: string;
  before: string;
  after: string;
}

const show = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === '' ? '—' : String(v);

/** Những gì khác nhau giữa phiên bản đang duyệt và bản trước (P-10: “thay đổi so với bản trước”). */
export function diffVersions(prev: ExerciseVersion, next: ExerciseVersion): Change[] {
  const out: Change[] = [];
  const push = (
    label: string,
    a: string | number | null | undefined,
    b: string | number | null | undefined,
  ) => {
    if (show(a) !== show(b)) out.push({ label, before: show(a), after: show(b) });
  };
  push('Tên bài', prev.name, next.name);
  push('Mục tiêu học tập', prev.learningObjective, next.learningObjective);
  push('Quy trình tham chiếu', prev.referenceProcedure, next.referenceProcedure);
  push('Thời điểm', TIME_OF_DAY_LABELS[prev.timeOfDay], TIME_OF_DAY_LABELS[next.timeOfDay]);
  push('Giới hạn thời gian (phút)', prev.timeLimitMin, next.timeLimitMin);
  push('Giới hạn tốc độ (km/h)', prev.speedLimitKmh, next.speedLimitKmh);
  push('Ngưỡng đạt', prev.passThreshold, next.passThreshold);
  push('Số giai đoạn', prev.stages.length, next.stages.length);
  next.stages.forEach((s, i) => {
    const p = prev.stages[i];
    if (!p) return;
    const at = `Giai đoạn ${s.stageNumber}`;
    push(`${at}: kịch bản`, p.scenarioId, s.scenarioId);
    push(`${at}: tuyến`, p.routeCode, s.routeCode);
    push(`${at}: thời tiết bắt đầu`, p.startWeatherPresetId, s.startWeatherPresetId);
    push(`${at}: sự cố`, p.fault?.faultCode, s.fault?.faultCode);
    push(`${at}: số bước bắt buộc`, p.requiredStepOrders.length, s.requiredStepOrders.length);
    push(`${at}: số quy tắc chấm`, p.rules.length, s.rules.length);
    s.rules.forEach((r, j) => {
      const pr =
        p.rules.find((x) => x.mistakeType === r.mistakeType && x.triggerEvent === r.triggerEvent) ??
        p.rules[j];
      if (pr) push(`${at}: điểm trừ ${r.mistakeType ?? r.triggerEvent}`, pr.penalty, r.penalty);
    });
  });
  return out;
}
