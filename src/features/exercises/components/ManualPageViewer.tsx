import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, ImageOff, LoaderCircle } from 'lucide-react';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { cn } from '@/shared/utils/cn';

import { openImage, usePageImage } from '../api/referencesApi';
import type { ManualBox } from '../types';

interface ManualPageViewerProps {
  syllabusId: string;
  page: number;
  /** Trang của mục đang xem (chỉ trang có ảnh), theo thứ tự. */
  pages: number[];
  labelOf: (page: number) => string | null | undefined;
  titleBox?: ManualBox | null;
  quoteBoxes: ManualBox[];
  onPage: (page: number) => void;
  /** Nhãn cho trình đọc màn hình: "M-096 §8.5.3". */
  caption: string;
  /** Câu trích vừa chọn: ảnh tải xong thì cuộn tới khung này. */
  focusBox?: ManualBox;
}

/** Ảnh một trang giáo trình, khoanh tiêu đề mục (cam) và tô câu trích (vàng) đè lên ảnh theo toạ độ tỉ lệ 0 – 1. */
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
  const image = usePageImage(syllabusId, page);
  const focusRef = useRef<HTMLSpanElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const ready = Boolean(image.data);
  useEffect(() => {
    const img = imgRef.current;
    const mark = focusRef.current;
    if (!ready || focusBox?.page !== page || !img || !mark) return;
    // ảnh chưa có kích thước thì khung cuộn chưa đủ cao: đợi ảnh tải xong mới cuộn
    if (img.complete) scrollToCenter(mark);
    else img.addEventListener('load', () => scrollToCenter(mark), { once: true });
  }, [ready, focusBox, page]);
  const at = pages.indexOf(page);
  const label = labelOf(page);
  const missing = image.isError && toApiError(image.error)?.code === 'NOT_FOUND';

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
        {image.data ? (
          <Button variant="ghost" size="sm" onClick={() => image.data && openImage(image.data.blob)}>
            <ExternalLink aria-hidden /> Mở ảnh cỡ lớn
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
        {image.data ? (
          <>
            <img
              ref={imgRef}
              src={image.data.url}
              alt={`${caption}, trang ${label ?? page}`}
              className="block h-auto w-full"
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
            {image.isPending && !image.isError ? (
              <span className="flex items-center gap-2">
                <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải trang…
              </span>
            ) : (
              <span className="grid justify-items-center gap-2">
                <ImageOff className="size-6" aria-hidden />
                {missing
                  ? 'Trang này chưa có ảnh trên hệ thống. Training Manager xuất lại ảnh giáo trình để thêm trang.'
                  : 'Không tải được ảnh trang. Kiểm tra mạng rồi chọn lại trang.'}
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

/** Khung tỉ lệ → % của ảnh, nới thêm một chút để nét khoanh không đè chữ. */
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
