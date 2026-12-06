import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, FileX, LoaderCircle, RotateCw } from 'lucide-react';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { cn } from '@/shared/utils/cn';

import { openPdfTab, useManualPdf } from '../api/manualsApi';
import type { ManualBox } from '../types';
import type { PDFDocumentProxy } from '../utils/pdf';

interface ManualPageViewerProps {
  syllabusId: string;
  page: number;
  /** Trang của mục đang xem, theo thứ tự. */
  pages: number[];
  labelOf: (page: number) => string | null | undefined;
  titleBox?: ManualBox | null;
  quoteBoxes: ManualBox[];
  onPage: (page: number) => void;
  /** Nhãn cho trình đọc màn hình: "M-096 §8.5.3". */
  caption: string;
  /** Câu trích vừa chọn: vẽ trang xong thì cuộn tới khung này. */
  focusBox?: ManualBox;
}

/** Một trang PDF giáo trình (pdf.js vẽ lên canvas), khoanh tiêu đề mục (cam) và tô câu trích (vàng) đè lên theo toạ độ tỉ lệ 0 – 1. */
export function ManualPageViewer({
  syllabusId,
  page,
  pages,
  labelOf,
  titleBox,
  quoteBoxes,
  onPage,
  caption,
  focusBox,
}: ManualPageViewerProps) {
  const pdf = useManualPdf(syllabusId);
  const focusRef = useRef<HTMLSpanElement>(null);
  const [drawn, setDrawn] = useState<number | null>(null);
  useEffect(() => {
    const mark = focusRef.current;
    // trang chưa vẽ xong thì khung cuộn chưa đủ cao: đợi vẽ xong mới cuộn
    if (drawn !== page || focusBox?.page !== page || !mark) return;
    scrollToCenter(mark);
  }, [drawn, focusBox, page]);
  const at = pages.indexOf(page);
  const label = labelOf(page);
  const missing = pdf.isError && toApiError(pdf.error)?.code === 'NOT_FOUND';

  return (
    <figure className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            onClick={() => onPage(pages[at - 1] ?? page)}
            disabled={at <= 0}
            aria-label="Trang trước"
          >
            <ChevronLeft aria-hidden />
          </Button>
          <span className="min-w-32 text-center text-sm">
            <span className="font-semibold">Trang {label ?? '—'}</span>
            <span className="text-muted-foreground"> · PDF tr. {page}</span>
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => onPage(pages[at + 1] ?? page)}
            disabled={at < 0 || at >= pages.length - 1}
            aria-label="Trang sau"
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
        {pdf.data ? (
          <Button variant="ghost" size="sm" onClick={() => pdf.data && openPdfTab(pdf.data.data, page)}>
            <ExternalLink aria-hidden /> Mở PDF
          </Button>
        ) : null}
      </div>

      {pages.length > 1 ? (
        <div className="flex flex-wrap gap-1" role="group" aria-label="Các trang của mục">
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPage(p)}
              aria-current={p === page ? 'page' : undefined}
              className={cn(
                'rounded-full border border-border px-2.5 py-1 font-mono text-xs transition-colors',
                p === page ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted',
              )}
            >
              {labelOf(p) ?? p}
            </button>
          ))}
        </div>
      ) : null}

      <div className="relative overflow-hidden rounded-2xl border border-border bg-white">
        {pdf.data ? (
          <>
            <PdfPage
              doc={pdf.data.doc}
              page={page}
              label={`${caption}, trang ${label ?? page}`}
              onDrawn={setDrawn}
            />
            {quoteBoxes
              .filter((b) => b.page === page)
              .map((b, i) => (
                <span
                  key={`q${i}`}
                  ref={b === focusBox ? focusRef : undefined}
                  aria-hidden
                  className="pointer-events-none absolute rounded-sm bg-mark/45 mix-blend-multiply"
                  style={boxStyle(b, 0.004)}
                />
              ))}
            {titleBox && titleBox.page === page ? (
              <span
                aria-hidden
                className="pointer-events-none absolute rounded-md border-[3px] border-brand"
                style={boxStyle(titleBox, 0.008)}
              />
            ) : null}
          </>
        ) : (
          <div className="grid aspect-[1/1.414] place-items-center p-6 text-center text-sm text-muted-foreground">
            {pdf.isPending && !pdf.isError ? (
              <span className="flex items-center gap-2">
                <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải giáo trình…
              </span>
            ) : (
              <span className="grid justify-items-center gap-2">
                <FileX className="size-6" aria-hidden />
                {missing
                  ? 'Bản giáo trình này chưa có PDF. Training Manager nạp PDF ở trang Giáo trình.'
                  : 'Không mở được giáo trình. Bấm Thử lại; vẫn lỗi thì tải lại trang (Ctrl + F5).'}
                {missing ? null : (
                  <Button variant="outline" size="sm" onClick={() => void pdf.refetch()}>
                    <RotateCw aria-hidden /> Thử lại
                  </Button>
                )}
              </span>
            )}
          </div>
        )}
      </div>
      <figcaption className="sr-only">
        {caption}: khung cam là tiêu đề mục, nền vàng là câu trích của kịch bản.
      </figcaption>
    </figure>
  );
}

/**
 * Vẽ một trang PDF vừa bề rộng khung (nét theo mật độ điểm ảnh màn hình). Đổi trang / đổi cỡ khung thì huỷ lượt vẽ cũ.
 * Canvas giữ đúng tỉ lệ trang nên khung tỉ lệ 0 – 1 đặt bằng % như với ảnh trước đây.
 */
function PdfPage({
  doc,
  page,
  label,
  onDrawn,
}: {
  doc: PDFDocumentProxy;
  page: number;
  label: string;
  onDrawn: (page: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = canvasRef.current?.parentElement;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry?.contentRect.width ?? 0)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width === 0) return;
    let cancelled = false;
    let task: { cancel: () => void; promise: Promise<void> } | undefined;
    void (async () => {
      const p = await doc.getPage(page);
      if (cancelled) return;
      const base = p.getViewport({ scale: 1 });
      const ratio = window.devicePixelRatio || 1;
      const viewport = p.getViewport({ scale: (width / base.width) * ratio });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.aspectRatio = `${base.width} / ${base.height}`;
      task = p.render({ canvas, viewport });
      try {
        await task.promise;
        if (!cancelled) onDrawn(page);
      } catch {
        // lượt vẽ bị huỷ khi đổi trang — bỏ qua
      }
    })();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, page, width, onDrawn]);
  return <canvas ref={canvasRef} role="img" aria-label={label} className="block h-auto w-full" />;
}

/** Khung tỉ lệ → % của trang, nới thêm một chút để nét khoanh không đè chữ. */
function boxStyle(b: ManualBox, pad: number) {
  return {
    left: `${(b.x - pad) * 100}%`,
    top: `${(b.y - pad) * 100}%`,
    width: `${(b.w + pad * 2) * 100}%`,
    height: `${(b.h + pad * 2) * 100}%`,
  };
}

/**
 * Cuộn khung cuộn gần nhất chứa câu trích để câu nằm giữa. Không dùng scrollIntoView: khung trang giáo trình là vùng
 * sticky có thanh cuộn riêng, scrollIntoView cuộn cả trang ngoài mà câu vẫn bị khuất trong khung.
 */
function scrollToCenter(el: HTMLElement) {
  let parent = el.parentElement;
  while (
    parent &&
    !(parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY))
  )
    parent = parent.parentElement;
  const target = el.getBoundingClientRect();
  if (parent) {
    const box = parent.getBoundingClientRect();
    parent.scrollBy({ top: target.top - box.top - box.height / 2, behavior: 'smooth' });
  } else {
    window.scrollBy({ top: target.top - window.innerHeight / 2, behavior: 'smooth' });
  }
}
