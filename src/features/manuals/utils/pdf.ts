import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// pdf.js (Apache-2.0) đọc PDF giáo trình ngay trên trình duyệt (Duy 27/11: không tạo ảnh trang trên máy chủ). Worker tách chunk riêng.
GlobalWorkerOptions.workerSrc = workerUrl;

export type { PDFDocumentProxy };

export function openPdf(data: ArrayBuffer): Promise<PDFDocumentProxy> {
  // pdf.js chiếm quyền ArrayBuffer (chuyển sang worker): đưa bản sao để file trong cache vẫn dùng lại được (mở PDF ở thẻ mới)
  return getDocument({ data: new Uint8Array(data.slice(0)) }).promise;
}
