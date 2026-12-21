import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Crosshair, Home, Layers, LoaderCircle, PanelLeft, PanelRight } from 'lucide-react';
import { useCallback, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { StateBox } from '@/shared/components/StateBox';
import { MEDIA } from '@/shared/constants/media';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';

import { authoringErrors, useSetAnchor } from '../api/authoringApi';
import { useSetComponentStatus } from '../api/vehiclesApi';
import { usePanelSize } from '../hooks/usePanelSize';
import { useShortcuts } from '../hooks/useShortcuts';
import { nounOf, type Vector, type VehicleComponent, type VehicleDetail } from '../types';
import { PlaybackClock } from '../utils/actionTimeline';

import type { AnchorTarget } from './AnchorMarker';
import { ComponentPanel, type ComponentPanelHandle } from './ComponentPanel';
import type { BuiltInDemo } from './BuiltInDemos';
import { ComponentTree } from './ComponentTree';
import { EditorToolbar, ToolButton, type Tool } from './EditorToolbar';
import { ResizeHandle } from './ResizeHandle';
import { SideTab } from './SideTab';
import type { ModelViewerHandle, PieceTone } from './ModelViewer';
import { VehicleStatusBadge } from './VehicleStatusBadge';
import { ViewerPane } from './ViewerPane';

/** Một bộ phận trong `explore-parts.json` do Unity xuất: khu vực, tên node renderer trong GLB, chấm mặc định (hệ GLB). */
interface ExplorePart {
  zone: 'EXTERIOR' | 'CABIN';
  nodes: string[];
  anchors: Vector[];
  /** Hoạt động như màn Tìm hiểu hiện (Duy 21/12); file xuất trước đó không có thì coi như không có hoạt động. */
  demos?: BuiltInDemo[];
}

type ExploreParts = Record<string, { parts: Record<string, ExplorePart> }>;

/** Bộ phận xe có sẵn khớp bộ phận Unity theo highlight key = Id trong danh mục Tìm hiểu. */
const keyOf = (c: VehicleComponent) => c.highlightKey ?? '';
const NO_ISSUES: ReadonlyMap<string, string> = new Map();
const ZONE_RANK: Record<ExplorePart['zone'], number> = { EXTERIOR: 0, CABIN: 1 };

function useExploreParts() {
  return useQuery({
    queryKey: ['vehicle-files', 'explore-parts'],
    queryFn: async (): Promise<ExploreParts> => {
      const res = await fetch(MEDIA.explore.parts);
      if (!res.ok) throw new Error('explore-parts');
      return (await res.json()) as ExploreParts;
    },
    staleTime: Infinity,
  });
}

/**
 * Màn chỉnh sửa của 5 xe / thiết bị có sẵn (contract.64, Duy 18/12): cùng bố cục và cùng khung bộ phận (`ComponentPanel builtIn`) với xe tự
 * thêm — sửa chữ, hiện / ẩn với học viên, chấm ở màn Tìm hiểu; model, mảnh và hoạt động nằm sẵn trong bản mô phỏng. Model và chấm mặc định do Unity xuất (`MEDIA.explore`); kéo
 * chấm trên mảnh của bộ phận rồi thả ra thì lưu, Unity hiện một chấm ở đó thay các chấm tự đặt. Bộ phận ngừng dùng không có ở màn Tìm hiểu nên
 * không liệt kê.
 */
export function BuiltInEditor({ vehicle, tabs }: { vehicle: VehicleDetail; tabs?: ReactNode }) {
  const data = useExploreParts();
  const setAnchor = useSetAnchor(vehicle.id);
  const [clock] = useState(() => new PlaybackClock());
  const viewer = useRef<ModelViewerHandle>(null);
  const panel = useRef<ComponentPanelHandle>(null);
  const parts = data.data?.[vehicle.code]?.parts;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Cùng khoá với màn soạn xe tự thêm: kéo giãn một lần là hai màn giống nhau
  const left = usePanelSize('left', 272, 200, 480);
  const right = usePanelSize('right', 400, 288, 640);

  // Cây một cấp như danh mục Unity; số mảnh lấy từ model Unity xuất
  const components = useMemo(
    () =>
      parts
        ? vehicle.components
            .filter((c) => parts[keyOf(c)])
            // Thứ tự như danh sách ở Tìm hiểu xe (ExploreUI.SetParts): ngoài xe trước, cabin sau, mỗi nhóm theo danh mục
            .sort(
              (a, b) =>
                ZONE_RANK[parts[keyOf(a)]?.zone ?? 'EXTERIOR'] -
                  ZONE_RANK[parts[keyOf(b)]?.zone ?? 'EXTERIOR'] ||
                a.displayOrder - b.displayOrder ||
                a.name.localeCompare(b.name, 'vi'),
            )
            .map((c, i) => ({
              ...c,
              parentId: null,
              displayOrder: i + 1, // cây tự xếp theo displayOrder
              nodes: parts[keyOf(c)]?.nodes ?? [],
            }))
        : [],
    [parts, vehicle.components],
  );
  const selected = components.find((c) => c.id === selectedId) ?? null;
  const info = selected && parts ? parts[keyOf(selected)] : undefined;
  const setStatus = useSetComponentStatus(vehicle.id);
  const formRef = useRef<HTMLFormElement>(null);
  const dirty = useRef(false);
  const onDirtyChange = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);

  const ownerOf = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of components) for (const n of c.nodes) if (!map.has(n)) map.set(n, c.id);
    return map;
  }, [components]);

  const toneOf = useCallback(
    (piece: string): PieceTone => (selectedId && ownerOf.get(piece) === selectedId ? 'selected' : 'plain'),
    [ownerOf, selectedId],
  );

  function select(id: string | null, focus = true) {
    if (id === selectedId) return;
    if (dirty.current && !window.confirm('Phần chữ của bộ phận đang mở chưa lưu. Bỏ thay đổi?')) return;
    setSelectedId(id);
    const nodes = components.find((c) => c.id === id)?.nodes;
    if (focus && nodes?.length) viewer.current?.focus(nodes);
  }

  const anchorTarget = useMemo<AnchorTarget | null>(() => {
    // Bộ phận đang ẩn không có ở màn Tìm hiểu nên không có chấm
    if (!selected || !info || selected.status !== 'ACTIVE') return null;
    const component = selected;
    return {
      parts: components.map((c) => ({ id: c.id, nodes: c.nodes })),
      partId: component.id,
      anchor: (component.anchor as Vector | null | undefined) ?? null,
      defaults: info.anchors,
      inside: info.zone === 'CABIN',
      onMove: async (point: Vector) => {
        try {
          await setAnchor.mutateAsync({ componentId: component.id, anchor: point });
          toast.success(`Đã đặt chấm của ${component.name}.`);
        } catch (error) {
          toast.error(authoringErrors(error).join(' '));
          throw error;
        }
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setAnchor đổi mỗi lần vẽ, không làm đổi chấm
  }, [selected, info, components]);

  async function toggleShown(c: VehicleComponent, show: boolean) {
    // Bộ phận đang mở ở cột phải: đi qua cột phải để chữ đang soạn được kiểm và lưu trước khi hiện
    if (panel.current && c.id === selectedId) return panel.current.setShown(show);
    try {
      await setStatus.mutateAsync({ componentId: c.id, status: show ? 'ACTIVE' : 'RETIRED' });
      toast.success(show ? `Học viên thấy ${c.name}.` : `Đã ẩn ${c.name} với học viên.`);
    } catch (error) {
      toast.error(authoringErrors(error).join(' '));
    }
  }

  // Cùng thanh công cụ với màn soạn xe tự thêm; xe có sẵn chỉ có chế độ Bộ phận và các nút xem
  const modes: Tool[] = [
    { id: 'mode-parts', short: 'Bộ phận', label: 'Bộ phận', icon: Layers, pressed: true, run: () => {} },
  ];
  const selectedPieces = selected?.nodes ?? [];
  const viewTools: Tool[] = [
    {
      id: 'home',
      label: 'Về góc mở đầu',
      icon: Home,
      disabled: !parts,
      run: () => viewer.current?.focus([]),
    },
    {
      id: 'focus',
      label: 'Phóng tới phần đang chọn',
      icon: Crosshair,
      keys: 'F',
      disabled: selectedPieces.length === 0,
      run: () => viewer.current?.focus(selectedPieces),
    },
  ];
  useShortcuts(viewTools);

  return (
    <div className="flex flex-col gap-2 lg:-mb-5 lg:h-[calc(100dvh-6.25rem)] lg:min-h-[34rem]">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to={`${ROUTES.vehicles}?vehicle=${vehicle.id}`}
            aria-label={`Về thông tin ${nounOf(vehicle)}`}
            title={`Về thông tin ${nounOf(vehicle)}`}
            className="grid size-9 shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </Link>
          <h1 className="min-w-0 truncate text-lg font-semibold tracking-tight">{vehicle.name}</h1>
          <VehicleStatusBadge status={vehicle.status} />
        </div>
        {tabs}
        <p className="ml-auto text-xs text-muted-foreground">
          Model, mảnh và hoạt động nằm sẵn trong bản mô phỏng; ở đây sửa thông tin bộ phận và chấm học viên
          bấm.
        </p>
      </header>
      <EditorToolbar
        start={
          <div className="flex shrink-0 gap-0.5 rounded-xl bg-muted/60">
            {modes.map((t) => (
              <ToolButton key={t.id} tool={t} />
            ))}
          </div>
        }
        groups={[viewTools]}
        end={
          <span className="hidden lg:flex">
            <ToolButton
              tool={{
                id: 'left',
                label: left.open ? 'Gập cột trái' : 'Mở cột trái',
                icon: PanelLeft,
                run: left.toggle,
              }}
            />
            <ToolButton
              tool={{
                id: 'right',
                label: right.open ? 'Gập cột phải' : 'Mở cột phải',
                icon: PanelRight,
                run: right.toggle,
              }}
            />
          </span>
        }
      />

      {data.isPending ? (
        <StateBox>
          <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải danh sách bộ phận…
        </StateBox>
      ) : data.isError || !parts ? (
        <StateBox tone="error">
          Chưa có model của {vehicle.name} cho màn này. Tải lại trang; vẫn lỗi thì báo đội phát triển xuất lại
          model từ bản mô phỏng.
        </StateBox>
      ) : (
        <div
          className="flex min-h-0 flex-1 flex-col gap-2 lg:flex-row lg:gap-0"
          style={{ '--left': `${left.size}px`, '--right': `${right.size}px` } as CSSProperties}
        >
          <section
            aria-label="Cấu trúc"
            className={cn(
              'flex max-h-96 min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card lg:max-h-none lg:w-(--left) lg:shrink-0',
              !left.open && 'lg:hidden',
            )}
          >
            <div role="tablist" aria-label="Cột trái" className="flex gap-1 p-2 pb-1">
              <SideTab label="Bộ phận" count={components.length} active onClick={() => {}} />
            </div>
            <ComponentTree
              components={components}
              selectedId={selectedId}
              issues={NO_ISSUES}
              actions={null}
              openActionId={null}
              naming={null}
              onNamed={() => {}}
              onAddInside={() => {}}
              onOpenAction={() => {}}
              onSelect={(id) => select(id)}
              onMove={() => {}}
              onToggleShown={(c, show) => void toggleShown(c, show)}
              readOnly
            />
          </section>
          {left.open ? <ResizeHandle panel={left} side="left" label="Bề rộng cột trái" /> : null}

          <ViewerPane
            ref={viewer}
            vehicleId={vehicle.id}
            model={undefined}
            path={MEDIA.explore.model(vehicle.code)}
            pending={false}
            error={null}
            onRetry={() => {}}
            onUpload={() => {}}
            captionOnly={false}
            highlighted={false}
            toneOf={toneOf}
            onPick={(piece) => select(piece ? (ownerOf.get(piece) ?? null) : null, false)}
            clock={clock}
            anchor={anchorTarget}
          />
          {right.open ? <ResizeHandle panel={right} side="right" label="Bề rộng cột phải" /> : null}

          <section
            aria-label="Thuộc tính"
            className={cn(
              'flex min-h-0 flex-col overflow-y-auto rounded-2xl border border-border bg-card lg:w-(--right) lg:shrink-0',
              !right.open && 'lg:hidden',
            )}
          >
            {selected ? (
              <ComponentPanel
                key={selected.id}
                formRef={formRef}
                handle={panel}
                vehicle={vehicle}
                component={selected}
                picking={false}
                piecesFromModel
                onPickingChange={() => {}}
                onRemovePiece={() => {}}
                onDirtyChange={onDirtyChange}
                onClose={() => select(null)}
                onDeleted={() => {}}
                actionCount={0}
                onOpenActions={() => {}}
                builtIn
                builtInDemos={info?.demos}
                onFocusPiece={(piece) => viewer.current?.focus([piece])}
              />
            ) : (
              <p className="p-4 text-sm text-muted-foreground">
                Chọn một bộ phận trong cây hoặc trên model để sửa thông tin học viên đọc và kéo chấm học viên
                bấm ở Tìm hiểu xe.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
