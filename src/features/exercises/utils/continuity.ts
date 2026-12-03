import type { Schema } from '@/types/api';
import type { Scenario } from '@/features/scenarios';

import type { ExerciseStageInput } from '../types';

type State = Schema<'ScenarioState'>;
type Variant = Schema<'ScenarioStateVariant'>;
type Spot = NonNullable<State['spot']>;
export type StageContinuity = Schema<'StageContinuity'>;

/**
 * Bài nhiều giai đoạn có liền mạch không (GĐ3, contract.35) — chép đúng thuật toán + câu chữ của Backend `StageContinuity` để W-08
 * báo ngay khi đang soạn, không phải lưu mới biết. Backend vẫn trả `continuity` khi lưu / kiểm tra; hai bên lệch thì sửa cả hai.
 * Chỉ cảnh báo: Unity tự chuyển cảnh khi không khớp, bài vẫn lưu / nộp được.
 */

/** Nhánh có tên của kịch bản (kịch bản một cách làm có một nhánh rỗng → danh sách rỗng). */
export const branchesOf = (scenario: Scenario | undefined): string[] => [
  ...new Set((scenario?.stateVariants ?? []).map((v) => v.branch).filter((b) => b.length > 0)),
];

export function checkContinuity(
  stages: readonly ExerciseStageInput[],
  scenarios: ReadonlyMap<string, Scenario>,
): StageContinuity[] {
  const ordered = [...stages].sort((a, b) => a.stageNumber - b.stageNumber);
  if (ordered.length < 2) return [];
  const options = ordered.map((s) => optionsOf(s, scenarios.get(s.scenarioId)));

  // chọn một nhánh cho mỗi giai đoạn trên cả chuỗi (nhánh giai đoạn giữa dùng cho cả hai cặp), ít chỗ lệch nhất;
  // bằng nhau thì lấy nhánh đứng trước — như Backend
  const cost: number[][] = [options[0]!.map(() => 0)];
  const from: number[][] = [options[0]!.map(() => 0)];
  for (let i = 1; i < ordered.length; i++) {
    const c: number[] = [];
    const f: number[] = [];
    options[i]!.forEach((v, k) => {
      c[k] = Infinity;
      f[k] = 0;
      options[i - 1]!.forEach((u, j) => {
        const total = cost[i - 1]![j]! + count(u, v);
        if (total < c[k]!) {
          c[k] = total;
          f[k] = j;
        }
      });
    });
    cost.push(c);
    from.push(f);
  }
  const pick = ordered.map(() => 0);
  const last = cost[cost.length - 1]!;
  last.forEach((v, k) => {
    if (v < last[pick[pick.length - 1]!]!) pick[pick.length - 1] = k;
  });
  for (let i = ordered.length - 1; i > 0; i--) pick[i - 1] = from[i]![pick[i]!]!;

  const result: StageContinuity[] = [];
  for (let i = 1; i < ordered.length; i++) {
    const a = options[i - 1]![pick[i - 1]!];
    const b = options[i]![pick[i]!];
    if (!a || !b) continue;
    const fromStage = ordered[i - 1]!.stageNumber;
    const toStage = ordered[i]!.stageNumber;
    const differences = differencesOf(a.end, b.start, fromStage, toStage);
    result.push({
      fromStage,
      toStage,
      matches: differences.length === 0,
      differences,
      fromBranch: a.branch || null,
      toBranch: b.branch || null,
    });
  }
  return result;
}

function optionsOf(stage: ExerciseStageInput, scenario: Scenario | undefined): (Variant | null)[] {
  const variants = scenario?.stateVariants ?? [];
  if (variants.length === 0) return [null]; // chưa tải / kịch bản chưa có bảng trạng thái: bỏ qua cặp đó
  const chosen = stage.branch?.trim() ? variants.find((v) => v.branch === stage.branch?.trim()) : undefined;
  return chosen ? [chosen] : variants;
}

const count = (a: Variant | null, b: Variant | null) =>
  a && b ? differencesOf(a.end, b.start, 0, 0).length : 0;

export function differencesOf(end: State, start: State, fromStage: number, toStage: number): string[] {
  const list: string[] = [];
  const add = (what: string, e: string, s: string) =>
    list.push(`${what}: giai đoạn ${fromStage} kết thúc ${e}, giai đoạn ${toStage} bắt đầu ${s}`);

  if (end.position !== start.position)
    add('Vị trí', `ở ${place(end)}`, `ở ${place(start)}${gap(end.spot, start.spot)}`);
  if (end.player !== start.player) add('Người học', player(end.player), player(start.player));
  if (end.engineRunning !== start.engineRunning)
    add(
      'Động cơ',
      end.engineRunning ? 'máy đang nổ' : 'máy tắt',
      start.engineRunning ? 'máy đang nổ' : 'máy tắt',
    );
  else if (end.powered !== start.powered)
    add('Nguồn điện', end.powered ? 'có điện' : 'chưa có điện', start.powered ? 'có điện' : 'chưa có điện');
  if (end.parkingBrake !== start.parkingBrake)
    add('Phanh tay', brake(end.parkingBrake), brake(start.parkingBrake));
  if (end.gear.toUpperCase() !== start.gear.toUpperCase())
    add('Số', `ở số ${end.gear}`, `ở số ${start.gear}`);
  if (end.hitch !== start.hitch) add('Móc kéo', HITCH[end.hitch], HITCH[start.hitch]);
  else if (end.towbarWheelsUp !== start.towbarWheelsUp)
    add('Bánh đỡ cần kéo', wheels(end.towbarWheelsUp), wheels(start.towbarWheelsUp));
  if (end.chocked !== start.chocked) add('Chèn bánh', chock(end.chocked), chock(start.chocked));
  return list;
}

const place = (s: State) => (s.positionNote?.trim() ? `${s.positionNote} (${s.position})` : s.position);

const vi = (n: number, digits: number) =>
  n.toLocaleString('vi-VN', { maximumFractionDigits: digits, useGrouping: false });

/** Khoảng cách khi hai chỗ đo theo cùng một vật (cùng là xe / moóc / tàu bay). */
function gap(a: Spot | null | undefined, b: Spot | null | undefined): string {
  if (!a || !b || a.reference !== b.reference) return '';
  const metres = Math.hypot(a.x - b.x, a.z - b.z);
  const parts: string[] = [];
  if (metres >= 0.05) parts.push(`cách ${vi(metres, 1)} m`);
  if (a.yaw != null && b.yaw != null) {
    const turn = Math.abs(((((a.yaw - b.yaw) % 360) + 540) % 360) - 180);
    if (turn >= 1) parts.push(`lệch hướng ${vi(turn, 0)}°`);
  }
  return parts.length ? ` — ${parts.join(', ')}` : '';
}

const player = (p: State['player']) => (p === 'IN_CAB' ? 'người học trong cabin' : 'người học dưới đất');
const brake = (on: boolean) => (on ? 'đã cài phanh tay' : 'chưa cài phanh tay');
const wheels = (up: boolean) => (up ? 'đã thu bánh đỡ' : 'bánh đỡ chạm đất');
const chock = (on: boolean) => (on ? 'đã chèn bánh' : 'chưa chèn bánh');

const HITCH: Record<State['hitch'], string> = {
  NONE: 'không kéo gì',
  DOLLY_EMPTY: 'kéo dolly rỗng',
  DOLLY_ULD: 'kéo dolly có ULD',
  CARGO_TRAILER: 'kéo moóc hàng',
  GPU_TRAILER: 'kéo moóc GPU',
  TOWBAR_REAR_HITCH: 'cần kéo ở móc sau',
  TOWBAR_FRONT_HITCH: 'cần kéo ở móc trước',
  AIRCRAFT_FRONT_HITCH: 'đã nối tàu bay (móc trước)',
  AIRCRAFT_REAR_HITCH: 'đã nối tàu bay (móc sau)',
  TOWBAR_ON_GROUND: 'cần kéo đặt trên bánh đỡ, chưa nối',
};
