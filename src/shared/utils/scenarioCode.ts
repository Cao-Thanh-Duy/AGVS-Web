// Mã kịch bản người dùng thấy, thống nhất với bản mô phỏng Unity (Duy 29/11): F16D "Pushback-07", F4D "Tractor-07".
// Chỉ đổi chữ hiển thị — mã Backend (S07-F16D-PushbackA320) vẫn là khoá gửi / tra cứu.
const BACKEND = /^S(\d{2})-(F4D|F16D)(?:-[A-Za-z0-9]+)?$/i;

export function scenarioDisplayCode(code: string): string;
export function scenarioDisplayCode(code: string | null | undefined): string | undefined;
export function scenarioDisplayCode(code: string | null | undefined): string | undefined {
  if (!code) return code ?? undefined;
  const m = BACKEND.exec(code);
  if (!m) return code;
  return `${m[2]!.toUpperCase() === 'F16D' ? 'Pushback' : 'Tractor'}-${m[1]}`;
}

// Thứ tự kịch bản như thẻ S-09 của Unity (Duy 01/12): F4D trước F16D, mỗi xe theo số tăng dần.
// So chữ thường ("F16D" < "F4D") đẩy F16D lên trước — không dùng localeCompare trên vehicleCode.
const VEHICLE_RANK: Record<string, number> = { F4D: 0, F16D: 1 };

export function compareVehicleCodes(a: string, b: string): number {
  return (VEHICLE_RANK[a.toUpperCase()] ?? 9) - (VEHICLE_RANK[b.toUpperCase()] ?? 9) || a.localeCompare(b);
}

export function compareScenarioCodes(a: string, b: string): number {
  const ma = BACKEND.exec(a);
  const mb = BACKEND.exec(b);
  if (ma && mb)
    return compareVehicleCodes(ma[2]!, mb[2]!) || Number(ma[1]) - Number(mb[1]) || a.localeCompare(b);
  if (ma || mb) return ma ? -1 : 1;
  return a.localeCompare(b, 'vi', { numeric: true });
}
