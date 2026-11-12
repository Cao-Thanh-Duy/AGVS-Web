/** Lưu Blob thành file trên máy người dùng (mẫu import, file kết quả, xuất CSV / PDF). */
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
