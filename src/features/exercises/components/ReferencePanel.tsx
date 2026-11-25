import { ArrowLeft, ChevronRight, LoaderCircle } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';

import { StateBox } from '@/shared/components/StateBox';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';

import { useManual, useVersionReferences } from '../api/referencesApi';
import {
  buildReferenceTree,
  type RefChip,
  type RefNode,
  type RefTree,
  type StageInfo,
} from '../utils/referenceTree';

import { ManualPageViewer } from './ManualPageViewer';

interface ReferencePanelProps {
  versionId: string;
  exerciseCode?: string | null;
  exerciseName: string;
  stages: readonly StageInfo[];
  /** Bài đang có thay đổi chưa lưu: tham chiếu là của bản đã lưu. */
  dirty: boolean;
  onClose: () => void;
}

interface Selection {
  node: RefNode;
  chip: RefChip;
}

const TREE_MIN = 280;
const TREE_MAX = 720;
const TREE_DEFAULT = 400;
const WIDTH_KEY = 'agvs.ref.treeWidth';

function readWidth() {
  try {
    const saved = Number(localStorage.getItem(WIDTH_KEY));
    return saved >= TREE_MIN && saved <= TREE_MAX ? saved : TREE_DEFAULT;
  } catch {
    return TREE_DEFAULT;
  }
}

/** "VJC-VJAA-M-096" → "M-096". */
const shortCode = (code: string) => code.replace(/^VJC-VJAA-/, '');

/**
 * Panel "Tham chiếu giáo trình" của W-08: đè lên màn soạn bài (chừa thanh bên Portal). Trái là cây Bài tập → Giai đoạn
 * → Bước / Quy tắc kèm mục M-095 / M-096 được trích; phải là ảnh trang của mục đang chọn, khoanh tiêu đề, tô câu trích.
 */
export function ReferencePanel({
  versionId,
  exerciseCode,
  exerciseName,
  stages,
  dirty,
  onClose,
}: ReferencePanelProps) {
  const refs = useVersionReferences(versionId);
  const tree = useMemo(() => (refs.data ? buildReferenceTree(refs.data, stages) : null), [refs.data, stages]);
  const left = useMainLeft();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = 'hidden'; // trang soạn bài phía sau không cuộn theo
    const onKey = (e: globalThis.KeyboardEvent) => {
      // hộp thoại Radix (nếu có) tự xử lý Esc trước
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      root.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const editions = [
    ...new Set(
      (refs.data?.manuals ?? []).map(
        (g) => `${g.syllabusCode}${g.editionLabel ? ` (${g.editionLabel})` : ''}`,
      ),
    ),
  ];

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Tham chiếu giáo trình"
      style={{ left }}
      className="ref-slide-in fixed inset-y-0 right-0 z-40 flex flex-col bg-background text-foreground shadow-[-18px_0_40px_rgba(0,0,0,0.08)]"
    >
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-4 py-4 lg:px-7">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Đóng tham chiếu, về màn soạn bài"
          title="Đóng (Esc)"
          className="grid size-11 flex-none cursor-pointer place-items-center rounded-full bg-card shadow-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold tracking-tight">Tham chiếu giáo trình</h2>
          <p className="truncate text-sm text-muted-foreground">
            {[exerciseCode, exerciseName || 'Bài tập', ...editions].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="hidden items-center gap-4 text-xs text-muted-foreground md:flex">
          <span className="inline-flex items-center gap-1.5">
            <i aria-hidden className="inline-block h-3 w-4.5 rounded-[3px] border-[2.5px] border-brand" />
            Tiêu đề mục
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i aria-hidden className="inline-block h-3 w-4.5 rounded-[3px] bg-mark" />
            Câu trích
          </span>
          <span>
            <kbd className="rounded-md border border-border bg-card px-1.5 py-px font-mono text-[11px]">
              Esc
            </kbd>{' '}
            đóng
          </span>
        </div>
      </header>
      {dirty ? (
        <p className="border-b border-border bg-secondary/60 px-4 py-2 text-xs text-muted-foreground lg:px-7">
          Bài có thay đổi chưa lưu. Tham chiếu đang theo bản đã lưu, bấm Lưu nháp để cập nhật.
        </p>
      ) : null}

      {refs.isPending ? (
        <div className="p-6">
          <StateBox>
            <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải tham chiếu giáo trình…
          </StateBox>
        </div>
      ) : refs.isError ? (
        <div className="p-6">
          <StateBox tone="error">{describeApiError(refs.error)}</StateBox>
        </div>
      ) : tree && tree.total > 0 ? (
        <PanelBody tree={tree} exerciseName={exerciseName} />
      ) : (
        <div className="p-6">
          <StateBox>
            Bài này chưa trích mục giáo trình nào ở quy trình tham chiếu, bước hay quy tắc chấm.
          </StateBox>
        </div>
      )}
    </section>
  );
}

function PanelBody({ tree, exerciseName }: { tree: RefTree; exerciseName: string }) {
  const first = useMemo(() => {
    const all = [tree.exercise, ...tree.stages.flatMap((s) => [...s.steps, ...s.rules])];
    const node = all.find((n) => n.refs.length);
    return node?.refs[0] ? { node, chip: node.refs[0] } : undefined;
  }, [tree]);
  const [selected, setSelected] = useState<Selection | undefined>(first);
  const [width, setWidth] = useState(readWidth);
  const bodyRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);

  const select = (node: RefNode, chip: RefChip | undefined = node.refs[0]) => {
    if (!chip) return;
    setSelected({ node, chip });
    viewerRef.current?.scrollTo({ top: 0 });
  };

  const saveWidth = (w: number) => {
    const v = Math.max(TREE_MIN, Math.min(TREE_MAX, Math.round(w)));
    setWidth(v);
    try {
      localStorage.setItem(WIDTH_KEY, String(v));
    } catch {
      // trình duyệt chặn lưu trữ: chỉ không nhớ độ rộng
    }
  };

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    const leftEdge = bodyRef.current?.getBoundingClientRect().left ?? 0;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    const move = (ev: PointerEvent) => saveWidth(ev.clientX - leftEdge - 6);
    const up = () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
  };

  const isOn = (node: RefNode) => selected?.node.id === node.id;
  const chipOn = (node: RefNode, chip: RefChip) => isOn(node) && selected?.chip === chip;

  return (
    <div
      ref={bodyRef}
      style={{ ['--tw' as string]: `${width}px` }}
      className="grid min-h-0 flex-1 grid-rows-[minmax(0,42%)_minmax(0,1fr)] min-[1100px]:grid-cols-[var(--tw)_12px_minmax(0,1fr)] min-[1100px]:grid-rows-1"
    >
      <nav
        aria-label="Bài tập, giai đoạn, bước, quy tắc"
        className="min-h-0 overflow-auto border-b border-border px-4 pt-5 pb-10 min-[1100px]:border-b-0 lg:pl-7"
      >
        <div className="mb-3.5 rounded-[20px] bg-primary px-4 py-3.5 text-primary-foreground">
          <p className="text-[11px] tracking-[0.08em] uppercase opacity-60">Bài tập</p>
          <p className="mt-1 mb-2.5 font-bold">{exerciseName || 'Bài tập'}</p>
          {tree.exercise.refs.length ? (
            <>
              <p className="mb-1.5 text-[11px] tracking-[0.08em] uppercase opacity-60">
                Quy trình tham chiếu
              </p>
              <Chips
                node={tree.exercise}
                dark
                isOn={(c) => chipOn(tree.exercise, c)}
                onPick={(c) => select(tree.exercise, c)}
              />
            </>
          ) : (
            <p className="text-xs opacity-60">Quy trình tham chiếu chưa ghi mục giáo trình.</p>
          )}
        </div>

        {tree.stages.map((s, i) => (
          <details
            key={s.number}
            open={i === 0}
            className="group/stage mb-3 overflow-hidden rounded-[20px] border border-border bg-card"
          >
            <summary className="flex cursor-pointer list-none items-center gap-2.5 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span className="grid size-7 flex-none place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {s.number}
              </span>
              <span className="min-w-0 font-semibold leading-tight">
                Giai đoạn {s.number} · {s.title}
              </span>
              <span className="ml-auto grid flex-none justify-items-end gap-0.5 text-[11px] whitespace-nowrap text-muted-foreground">
                {s.shortCode ? (
                  <b className="rounded-full bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                    {s.shortCode}
                  </b>
                ) : null}
                {s.count} tham chiếu
              </span>
              <ChevronRight
                className="size-4 flex-none text-muted-foreground transition-transform group-open/stage:rotate-90"
                aria-hidden
              />
            </summary>
            <div className="pr-3 pb-3 pl-5">
              <Section label="Bước" count={s.steps.length}>
                {s.steps.map((n) => (
                  <Row key={n.id} node={n} on={isOn(n)} onSelect={() => select(n)}>
                    <span className="mr-1 font-mono text-xs text-muted-foreground">Bước {n.order}</span>
                    {n.title}
                    {n.refs.length ? (
                      <Chips node={n} isOn={(c) => chipOn(n, c)} onPick={(c) => select(n, c)} />
                    ) : (
                      <span className="mt-1 block text-xs text-muted-foreground">
                        Chưa ghi mục giáo trình
                      </span>
                    )}
                  </Row>
                ))}
              </Section>
              {s.rules.length ? (
                <Section label="Quy tắc" count={s.rules.length}>
                  {s.rules.map((n) => (
                    <Row key={n.id} node={n} on={isOn(n)} onSelect={() => select(n)}>
                      {n.title}
                      <Chips node={n} isOn={(c) => chipOn(n, c)} onPick={(c) => select(n, c)} />
                    </Row>
                  ))}
                </Section>
              ) : null}
            </div>
          </details>
        ))}
      </nav>

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Kéo để đổi độ rộng cột"
        aria-valuemin={TREE_MIN}
        aria-valuemax={TREE_MAX}
        aria-valuenow={width}
        tabIndex={0}
        title="Kéo để đổi độ rộng · bấm đúp để về mặc định"
        onPointerDown={startDrag}
        onDoubleClick={() => saveWidth(TREE_DEFAULT)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') saveWidth(width - 24);
          if (e.key === 'ArrowRight') saveWidth(width + 24);
        }}
        className="group/split relative hidden cursor-col-resize touch-none outline-none min-[1100px]:block"
      >
        <span className="absolute inset-y-0 left-[5px] w-0.5 bg-border transition-colors group-hover/split:bg-brand group-focus-visible/split:bg-brand" />
        <span className="absolute top-1/2 left-0.5 -mt-[22px] h-11 w-2 rounded-full border border-border bg-card shadow-sm transition-colors group-hover/split:border-brand group-focus-visible/split:border-brand" />
      </div>

      <div ref={viewerRef} className="min-h-0 overflow-auto px-4 pt-5 pb-10 lg:px-7">
        {selected ? (
          <Viewer key={`${selected.node.id}|${selected.chip.label}`} selection={selected} />
        ) : (
          <StateBox>Chọn một bước, quy tắc hoặc mục bên trái để xem trang giáo trình.</StateBox>
        )}
      </div>
    </div>
  );
}

function Section({ label, count, children }: { label: string; count: number; children: React.ReactNode }) {
  return (
    <details open className="group/sec relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 py-3 pl-1 text-[15px] font-bold hover:text-brand [&::-webkit-details-marker]:hidden">
        <span className="grid size-[22px] place-items-center rounded-full bg-secondary transition-transform group-open/sec:rotate-90">
          <ChevronRight className="size-3.5" aria-hidden />
        </span>
        {label}
        <span className="rounded-full bg-secondary px-2 py-px font-mono text-[11px] font-medium text-muted-foreground">
          {count}
        </span>
      </summary>
      <div className="ml-[11px] border-l-2 border-border pl-2">{children}</div>
    </details>
  );
}

function Row({
  node,
  on,
  onSelect,
  children,
}: {
  node: RefNode;
  on: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  const enabled = node.refs.length > 0;
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    onSelect();
  };
  // div role=button vì bên trong có nút chọn từng mục (không lồng button trong button)
  return (
    <div
      role={enabled ? 'button' : undefined}
      tabIndex={enabled ? 0 : undefined}
      aria-current={on ? 'true' : undefined}
      onClick={enabled ? onSelect : undefined}
      onKeyDown={enabled ? onKey : undefined}
      className={cn(
        'my-px block rounded-[14px] px-2.5 py-2 text-sm leading-snug outline-none focus-visible:ring-2 focus-visible:ring-ring',
        enabled ? 'cursor-pointer hover:bg-secondary' : 'opacity-60',
        on && 'bg-mark/25 ring-[1.5px] ring-mark ring-inset hover:bg-mark/25',
      )}
    >
      {children}
    </div>
  );
}

function Chips({
  node,
  dark,
  isOn,
  onPick,
}: {
  node: RefNode;
  dark?: boolean;
  isOn: (chip: RefChip) => boolean;
  onPick: (chip: RefChip) => void;
}) {
  return (
    <span className="mt-1.5 flex flex-wrap gap-1.5">
      {node.refs.map((c) => (
        <button
          key={`${c.group.syllabusCode}|${c.label}`}
          type="button"
          title={`${shortCode(c.group.syllabusCode)} ${c.item.display} ${c.item.title ?? ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onPick(c);
          }}
          aria-pressed={isOn(c)}
          className={cn(
            'cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[11px] outline-none focus-visible:ring-2 focus-visible:ring-ring',
            dark
              ? isOn(c)
                ? 'border-mark bg-mark text-black'
                : 'border-white/25 bg-white/10 text-white hover:border-white/60'
              : isOn(c)
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card hover:border-foreground',
          )}
        >
          {c.label}
        </button>
      ))}
    </span>
  );
}

function Viewer({ selection }: { selection: Selection }) {
  const { node, chip } = selection;
  const { group, item } = chip;
  const manual = useManual(group.syllabusId);
  const [page, setPage] = useState<number | undefined>(item.focusPages[0] ?? item.pages[0]);
  const [focusQuote, setFocusQuote] = useState<number>();
  const labels = useMemo(
    () => new Map((manual.data?.edition?.pages ?? []).map((p) => [p.pageIndex, p.label])),
    [manual.data],
  );
  const labelOf = (p: number) => labels.get(p);
  // cùng câu trích có thể lặp lại theo nhiều kịch bản: gộp theo chữ + trang
  const quotes = useMemo(() => {
    const seen = new Set<string>();
    return item.quotes.filter((q) => {
      const key = `${q.quote}|${q.boxes[0]?.page ?? ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [item.quotes]);
  const caption = `${shortCode(group.syllabusCode)} ${item.display}`;

  return (
    <div className="grid max-w-[900px] gap-3.5">
      <header className="grid gap-1">
        <h3 className="text-lg font-semibold tracking-tight">
          <span className="font-mono">{item.display}</span> {item.title ?? ''}
        </h3>
        <p className="text-sm text-muted-foreground">
          {item.startPageLabel ? `Bắt đầu trang in ${item.startPageLabel}` : 'Chưa có số trang'}
          {page ? (
            <>
              {' '}
              · đang xem trang <b className="text-foreground">{labelOf(page) ?? '—'}</b> (PDF tr. {page})
            </>
          ) : null}
          {!item.exact
            ? ` · mục lục không tách riêng ${item.display}, đang mở mục cha ${item.sectionCode ?? ''}`
            : ''}
        </p>
      </header>

      <p className="flex items-center gap-2.5 rounded-2xl border border-border bg-card px-3.5 py-2.5 text-sm">
        <span aria-hidden className="size-2 flex-none rounded-full bg-brand" />
        <span>
          Đang xem từ <b>{node.where}</b> — trích “{chip.label}”
        </span>
      </p>

      {quotes.length ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Câu trích của kịch bản">
          {quotes.map((q, i) => {
            const at = q.boxes[0]?.page;
            const usable = at !== undefined && item.pages.includes(at);
            return (
              <li key={`${q.quote}|${at ?? ''}`} className="max-w-full">
                <button
                  type="button"
                  disabled={!usable}
                  onClick={() => {
                    if (!usable) return;
                    setFocusQuote(i);
                    setPage(at);
                  }}
                  title={usable ? 'Mở trang có câu này' : 'Không tìm thấy câu này trên trang có ảnh'}
                  className="max-w-full cursor-pointer rounded-xl bg-mark/30 px-2.5 py-1.5 text-left text-xs hover:bg-mark/55 disabled:cursor-default disabled:opacity-60"
                >
                  “{q.quote.replace(/ \/ /g, ' ')}”
                  {at ? <span className="text-muted-foreground"> · {labelOf(at) ?? `tr. ${at}`}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {!group.hasImages || !group.syllabusId ? (
        <StateBox>
          Giáo trình này chưa có ảnh trang trên hệ thống. Training Manager nạp gói ảnh để xem trang.
        </StateBox>
      ) : item.pages.length === 0 || !page ? (
        <StateBox>Chưa có ảnh trang của mục này. Training Manager xuất lại ảnh giáo trình để thêm.</StateBox>
      ) : (
        <ManualPageViewer
          syllabusId={group.syllabusId}
          page={page}
          pages={item.pages}
          labelOf={labelOf}
          titleBox={item.titleBox}
          quoteBoxes={quotes.flatMap((q) => q.boxes)}
          focusBox={focusQuote === undefined ? undefined : quotes[focusQuote]?.boxes[0]}
          onPage={(p) => {
            setFocusQuote(undefined);
            setPage(p);
          }}
          caption={caption}
        />
      )}
    </div>
  );
}

/** Mép trái của vùng nội dung Portal (sau thanh bên) để panel đè lên màn soạn bài mà không che menu. */
function useMainLeft() {
  const [left, setLeft] = useState(0);
  useLayoutEffect(() => {
    const main = document.getElementById('portal-main');
    if (!main) return;
    const update = () => setLeft(main.getBoundingClientRect().left);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(main);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);
  return left;
}
