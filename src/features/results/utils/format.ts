/** Giây kể từ lúc bắt đầu phiên → "m:ss". */
export function formatElapsed(sec: number): string {
  const total = Math.max(0, Math.round(sec));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Thời lượng (giây) → "m:ss", từ một giờ trở lên "h:mm:ss" (Duy 07/12, cùng cách ghi với chip "Đã làm" của Unity). */
export function formatDuration(sec: number): string {
  const total = Math.max(0, Math.round(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
