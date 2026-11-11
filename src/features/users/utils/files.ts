/** Lưu Blob thành file trên máy người dùng (tải mẫu import, file kết quả import). */
export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  // trình duyệt cần URL còn sống tới khi bắt đầu tải
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Ô CSV: bọc ngoặc kép, chặn công thức Excel (ô bắt đầu = + - @) như CsvText của Backend. */
function csvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** CSV UTF-8 có BOM (Excel đọc đúng tiếng Việt), xuống dòng CRLF. */
export function toCsv(header: readonly string[], rows: readonly (readonly string[])[]): Blob {
  const lines = [header, ...rows].map((r) => r.map(csvCell).join(','));
  return new Blob(['﻿', lines.join('\r\n'), '\r\n'], { type: 'text/csv;charset=utf-8' });
}

/** Mật khẩu khởi tạo ngẫu nhiên đạt BR-05 (≥ 8 ký tự, có chữ và số); bỏ ký tự dễ nhầm 0 O 1 l I. */
export function generatePassword(length = 12): string {
  const letters = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const all = letters + digits;
  const pick = (set: string) => set[crypto.getRandomValues(new Uint32Array(1))[0]! % set.length]!;
  const chars = [pick(letters), pick(digits), ...Array.from({ length: length - 2 }, () => pick(all))];
  // trộn để chữ và số không luôn ở đầu
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0]! % (i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join('');
}
