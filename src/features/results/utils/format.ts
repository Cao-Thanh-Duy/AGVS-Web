/** Giây kể từ lúc bắt đầu phiên → "m:ss". */
export function formatElapsed(sec: number): string {
  const total = Math.max(0, Math.round(sec));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
