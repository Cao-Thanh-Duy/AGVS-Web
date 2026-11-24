import { AlertTriangle, BookOpen, LoaderCircle, Quote } from 'lucide-react';
import { useRef, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { StateBox } from '@/shared/components/StateBox';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';

import { useManual, useVersionReferences } from '../api/referencesApi';
import {
  USE_KIND_LABELS,
  type ExerciseReference,
  type ExerciseReferences,
  type ManualReferenceGroup,
} from '../types';

import { ManualPageViewer } from './ManualPageViewer';

interface Selection {
  group: ManualReferenceGroup;
  item: ExerciseReference;
}

/** Số chỗ dùng hiện sẵn; mục được nhiều bước trích (vd. §8.5.3 có 13) thì bấm để xem hết, ảnh trang không bị đẩy xuống. */
const USES_SHOWN = 4;

const keyOf = (g: ManualReferenceGroup, i: ExerciseReference) =>
  `${g.syllabusCode}|${i.code}|${i.endCode ?? ''}`;

/** "VJC-VJAA-M-096" → "M-096" cho chỗ hẹp. */
const shortCode = (code: string) => code.replace(/^VJC-VJAA-/, '');

/**
 * Tab "Tham chiếu giáo trình": mọi mục M-095 / M-096 bài tập trích (quy trình tham chiếu, kịch bản từng giai đoạn,
 * bước bắt buộc, nguồn quy tắc chấm), mỗi mục mở ảnh trang có khoanh tiêu đề và số trang in để tra lại giáo trình.
 */
export function ManualReferences({ versionId }: { versionId: string }) {
  const refs = useVersionReferences(versionId);
  if (refs.isPending)
    return (
      <StateBox>
        <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải tham chiếu giáo trình…
      </StateBox>
    );
  if (refs.isError) return <StateBox tone="error">{describeApiError(refs.error)}</StateBox>;
  if (refs.data.manuals.length === 0 && refs.data.otherSources.length === 0)
    return (
      <StateBox>
        Bài này chưa ghi mục giáo trình nào ở quy trình tham chiếu, kịch bản, bước hay quy tắc chấm.
      </StateBox>
    );
  return <ReferencesBody key={versionId} data={refs.data} />;
}

function ReferencesBody({ data }: { data: ExerciseReferences }) {
  const first = data.manuals
    .flatMap((g) => g.items.map((item) => ({ group: g, item })))
    .find((s) => s.item.sectionCode);
  const [selected, setSelected] = useState<Selection | undefined>(first);
  const [page, setPage] = useState<number | undefined>(first?.item.focusPages[0]);

  const detailRef = useRef<HTMLDivElement>(null);

  function select(group: ManualReferenceGroup, item: ExerciseReference) {
    setSelected({ group, item });
    setPage(item.focusPages[0] ?? item.pages[0]);
    // màn hẹp: danh sách nằm trên, chọn mục thì cuộn xuống trang giáo trình
    if (window.matchMedia('(max-width: 1023px)').matches)
      requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(16rem,23rem)_minmax(0,1fr)]">
      <div className="grid content-start gap-4">
        {data.manuals.map((g) => (
          <section
            key={g.syllabusCode}
            aria-label={g.syllabusCode}
            className="grid gap-2 rounded-3xl border border-border bg-card p-4"
          >
            <header className="grid gap-0.5 px-1">
              <h3 className="flex items-center gap-2 font-semibold">
                <BookOpen className="size-4 text-muted-foreground" aria-hidden />
                <span className="font-mono text-sm">{g.syllabusCode}</span>
              </h3>
              {g.title ? <p className="text-xs text-muted-foreground">{g.title}</p> : null}
              <p className="text-xs text-muted-foreground">
                {g.editionLabel ?? 'Chưa nạp ảnh giáo trình'} · {g.items.length} mục
              </p>
              {g.editionMismatch ? (
                <p className="mt-1 flex gap-1.5 text-xs text-destructive">
                  <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
                  Ảnh là lần ban hành khác với giáo trình đang dùng, đối chiếu lại trước khi dựa vào số trang.
                </p>
              ) : null}
            </header>
            <ul className="grid gap-1">
              {g.items.map((item) => {
                const on = selected && keyOf(selected.group, selected.item) === keyOf(g, item);
                return (
                  <li key={keyOf(g, item)}>
                    <button
                      type="button"
                      onClick={() => select(g, item)}
                      aria-current={on ? 'true' : undefined}
                      className={cn(
                        'grid w-full gap-0.5 rounded-2xl px-3 py-2 text-left transition-colors',
                        on ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
                      )}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-sm font-semibold">{item.display}</span>
                        <span
                          className={cn(
                            'font-mono text-xs',
                            on ? 'text-on-ink-muted' : 'text-muted-foreground',
                          )}
                        >
                          {item.startPageLabel
                            ? `tr. ${item.startPageLabel}`
                            : item.sectionCode
                              ? ''
                              : 'không có'}
                        </span>
                      </span>
                      <span
                        className={cn(
                          'line-clamp-2 text-xs',
                          on ? 'text-on-ink-muted' : 'text-muted-foreground',
                        )}
                      >
                        {item.title ?? 'Không có mục này trong mục lục giáo trình'}
                      </span>
                      <span
                        className={cn('text-[0.7rem]', on ? 'text-on-ink-muted' : 'text-muted-foreground')}
                      >
                        {item.uses.length} chỗ dùng
                        {item.quotes.length ? ` · ${item.quotes.length} câu trích` : ''}
                        {!item.exact && item.sectionCode ? ' · mở mục cha' : ''}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {data.otherSources.length ? (
          <section
            aria-label="Nguồn khác"
            className="grid gap-2 rounded-3xl border border-border bg-card p-4"
          >
            <h3 className="px-1 font-semibold">Nguồn khác</h3>
            <p className="px-1 text-xs text-muted-foreground">
              Không phải giáo trình (SRS, giá trị của nhóm…), không có ảnh trang.
            </p>
            <ul className="grid gap-1.5 px-1 text-sm">
              {data.otherSources.map((o) => (
                <li key={o.text}>
                  <span className="font-medium">{o.text}</span>
                  <span className="text-xs text-muted-foreground">
                    {' '}
                    · {o.uses.map((u) => u.label).join('; ')}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {/* màn rộng: trang giáo trình đứng yên khi cuộn danh sách mục dài */}
      <div
        ref={detailRef}
        className="min-w-0 scroll-mt-24 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:rounded-3xl"
      >
        {selected ? (
          <ReferenceDetail
            key={keyOf(selected.group, selected.item)}
            group={selected.group}
            item={selected.item}
            page={page}
            onPage={setPage}
          />
        ) : (
          <StateBox>Chọn một mục bên trái để xem trang giáo trình.</StateBox>
        )}
      </div>
    </div>
  );
}

function ReferenceDetail({
  group,
  item,
  page,
  onPage,
}: {
  group: ManualReferenceGroup;
  item: ExerciseReference;
  page: number | undefined;
  onPage: (page: number) => void;
}) {
  const manual = useManual(group.syllabusId);
  const [showAllUses, setShowAllUses] = useState(false);
  const [focusQuote, setFocusQuote] = useState<number>();
  const labels = new Map((manual.data?.edition?.pages ?? []).map((p) => [p.pageIndex, p.label]));
  const labelOf = (p: number) => labels.get(p);
  const quoteBoxes = item.quotes.flatMap((q) => q.boxes);
  const caption = `${shortCode(group.syllabusCode)} ${item.display}`;
  const range =
    item.startPageLabel && item.endPage && labels.get(item.endPage) && item.endPage !== item.startPage
      ? `tr. ${item.startPageLabel} – ${labels.get(item.endPage) ?? ''}`
      : item.startPageLabel
        ? `tr. ${item.startPageLabel}`
        : null;

  return (
    <section
      aria-label={caption}
      className="grid min-w-0 gap-4 rounded-3xl border border-border bg-card p-4 sm:p-5"
    >
      <header className="grid gap-1">
        <p className="font-mono text-xs font-semibold text-muted-foreground">
          {shortCode(group.syllabusCode)} · {group.editionLabel ?? 'chưa có ảnh'}
          {range ? ` · ${range}` : ''}
        </p>
        <h3 className="text-xl font-semibold tracking-tight">
          <span className="font-mono">{item.display}</span> {item.title ?? ''}
        </h3>
        {!item.sectionCode ? (
          <p className="text-sm text-destructive">
            Mục lục giáo trình không có {item.display}. Kiểm tra lại chữ tham chiếu ở bài / kịch bản.
          </p>
        ) : !item.exact ? (
          <p className="text-sm text-muted-foreground">
            Mục lục không tách riêng {item.display}, đang mở mục cha {item.sectionCode}.
          </p>
        ) : null}
      </header>

      <div className="grid gap-1.5">
        <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Dùng ở</h4>
        <ul className="grid gap-1 text-sm">
          {(showAllUses ? item.uses : item.uses.slice(0, USES_SHOWN)).map((u) => (
            <li
              key={`${u.label}|${u.note ?? ''}`}
              className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
            >
              <Badge variant="secondary">{USE_KIND_LABELS[u.kind]}</Badge>
              <span>{u.label}</span>
              {u.note ? <span className="text-muted-foreground">— {u.note}</span> : null}
            </li>
          ))}
        </ul>
        {item.uses.length > USES_SHOWN ? (
          <button
            type="button"
            onClick={() => setShowAllUses((v) => !v)}
            className="w-fit text-xs font-semibold underline underline-offset-2"
          >
            {showAllUses ? 'Thu gọn' : `Xem thêm ${item.uses.length - USES_SHOWN} chỗ dùng`}
          </button>
        ) : null}
      </div>

      {item.quotes.length ? (
        <div className="grid gap-1.5">
          <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Câu trích của kịch bản
          </h4>
          <ul className="flex flex-wrap gap-1.5">
            {item.quotes.map((q) => {
              const at = q.boxes[0]?.page;
              return (
                <li key={q.quote}>
                  <button
                    type="button"
                    disabled={!at}
                    onClick={() => {
                      if (!at) return;
                      setFocusQuote(item.quotes.indexOf(q));
                      onPage(at);
                    }}
                    title={at ? 'Mở trang có câu này' : 'Không tìm thấy câu này trong PDF'}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs hover:bg-muted disabled:opacity-60"
                  >
                    <Quote className="size-3" aria-hidden />
                    <span className={cn(at && 'rounded-sm bg-mark/60 px-0.5 text-black')}>{q.quote}</span>
                    {!at ? <span className="text-muted-foreground">(không tìm thấy)</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {!group.hasImages || !group.syllabusId ? (
        <StateBox>
          Giáo trình này chưa có ảnh trang trên hệ thống. Training Manager nạp gói ảnh để xem trang.
        </StateBox>
      ) : item.pages.length === 0 || !page ? (
        <StateBox>
          Chưa có ảnh trang của mục này{range ? ` (${range})` : ''}. Training Manager xuất lại ảnh giáo trình
          để thêm.
        </StateBox>
      ) : (
        <ManualPageViewer
          syllabusId={group.syllabusId}
          page={page}
          pages={item.pages}
          labelOf={labelOf}
          titleBox={item.titleBox}
          quoteBoxes={quoteBoxes}
          focusBox={focusQuote === undefined ? undefined : item.quotes[focusQuote]?.boxes[0]}
          onPage={onPage}
          caption={caption}
        />
      )}
    </section>
  );
}
