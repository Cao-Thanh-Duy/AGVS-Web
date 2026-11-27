import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// pdf.js (Apache-2.0) đọc PDF giáo trình ngay trên trình duyệt (Duy 27/11: không tạo ảnh trang trên máy chủ). Worker tách chunk riêng.
GlobalWorkerOptions.workerSrc = workerUrl;

export type { PDFDocumentProxy };

/** Quá thời gian này mà pdf.js chưa mở xong (worker không nạp được, trình duyệt giữ chunk cũ…) thì báo lỗi thay vì quay mãi. */
const OPEN_TIMEOUT_MS = 30_000;

export function openPdf(data: ArrayBuffer): Promise<PDFDocumentProxy> {
  // pdf.js chiếm quyền ArrayBuffer (chuyển sang worker): đưa bản sao để file trong cache vẫn dùng lại được (mở PDF ở thẻ mới)
  const task = getDocument({ data: new Uint8Array(data.slice(0)) });
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      void task.destroy();
      reject(new Error('PDF_OPEN_TIMEOUT'));
    }, OPEN_TIMEOUT_MS);
    task.promise.then(
      (doc) => {
        window.clearTimeout(timer);
        resolve(doc);
      },
      (err: unknown) => {
        window.clearTimeout(timer);
        reject(err instanceof Error ? err : new Error(String(err)));
      },
    );
  });
}
