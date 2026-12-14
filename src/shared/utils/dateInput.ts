/** Ngày dạng "yyyy-mm-dd" (giá trị API / URL) ↔ "dd/mm/yyyy" (chữ hiện cho người dùng). */

const pad = (n: number) => String(n).padStart(2, '0');

export function toIsoDay(year: number, month: number, day: number): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

/** Date theo giờ máy lúc 0 giờ; không dùng new Date("yyyy-mm-dd") vì chuỗi đó hiểu theo UTC, lệch ngày ở múi giờ âm. */
export function fromIsoDay(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

export function isoToText(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/** Nhận "14/12/2026", "1-2-2026", "14122026"; ngày không có thật (31/02) hoặc năm ngoài 1900 – 2100 → null. */
export function textToIso(text: string): string | null {
  const t = text.trim();
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(t);
  if (!m) return null;
  const [day, month, year] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  if (year < 1900 || year > 2100) return null;
  const d = new Date(year, month, day);
  return d.getMonth() === month && d.getDate() === day ? toIsoDay(year, month, day) : null;
}
