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
