import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Focus, LoaderCircle, MapPin, RotateCcw } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { StateBox } from '@/shared/components/StateBox';
import { MEDIA } from '@/shared/constants/media';
import { ROUTES } from '@/shared/constants/routes';

import { authoringErrors, useSetAnchor } from '../api/authoringApi';
import { nounOf, type Vector, type VehicleComponent, type VehicleDetail } from '../types';
import { PlaybackClock } from '../utils/actionTimeline';

import type { AnchorTarget } from './AnchorMarker';
import { ComponentTree } from './ComponentTree';
import type { ModelViewerHandle, PieceTone } from './ModelViewer';
import { VehicleStatusBadge } from './VehicleStatusBadge';
import { ViewerPane } from './ViewerPane';

/** Một bộ phận trong `explore-parts.json` do Unity xuất: khu vực, tên node renderer trong GLB, chấm mặc định (hệ GLB). */
interface ExplorePart {
  zone: 'EXTERIOR' | 'CABIN';
  nodes: string[];
  anchors: Vector[];
}

type ExploreParts = Record<string, { parts: Record<string, ExplorePart> }>;

/** Bộ phận xe có sẵn khớp bộ phận Unity theo highlight key = Id trong danh mục Tìm hiểu. */
const keyOf = (c: VehicleComponent) => c.highlightKey ?? '';
const NO_ISSUES: ReadonlyMap<string, string> = new Map();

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
 * Màn soạn của 5 xe / thiết bị có sẵn (contract.64, Duy 18/12): cùng bố cục màn soạn xe tự thêm (cây bộ phận · model · thuộc tính) nhưng chỉ
 * đặt chấm ở màn Tìm hiểu — model, bộ phận và hoạt động nằm sẵn trong bản mô phỏng. Model và chấm mặc định do Unity xuất (`MEDIA.explore`); kéo
 * chấm trên mảnh của bộ phận rồi thả ra thì lưu, Unity hiện một chấm ở đó thay các chấm tự đặt. Bộ phận ngừng dùng không có ở màn Tìm hiểu nên
 * không liệt kê.
 */
export function BuiltInEditor({ vehicle }: { vehicle: VehicleDetail }) {
  const data = useExploreParts();
  const setAnchor = useSetAnchor(vehicle.id);
  const [clock] = useState(() => new PlaybackClock());
  const viewer = useRef<ModelViewerHandle>(null);
  const parts = data.data?.[vehicle.code]?.parts;
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Cây một cấp như danh mục Unity; số mảnh lấy từ model Unity xuất
  const components = useMemo(
    () =>
      parts
        ? vehicle.components
            .filter((c) => c.status === 'ACTIVE' && parts[keyOf(c)])
            .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name, 'vi'))
            .map((c) => ({ ...c, parentId: null, nodes: parts[keyOf(c)]?.nodes ?? [] }))
        : [],
    [parts, vehicle.components],
  );
  const selected = components.find((c) => c.id === selectedId) ?? null;
  const info = selected && parts ? parts[keyOf(selected)] : undefined;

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
    setSelectedId(id);
    const nodes = components.find((c) => c.id === id)?.nodes;
    if (focus && nodes?.length) viewer.current?.focus(nodes);
  }

  const anchorTarget = useMemo<AnchorTarget | null>(() => {
    if (!selected || !info) return null;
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

  const custom = selected?.anchor != null;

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
        <span className="flex h-8 items-center gap-1.5 rounded-full bg-muted px-3 text-xs font-medium">
          <MapPin className="size-3.5" aria-hidden /> Chấm học viên bấm ở Tìm hiểu xe
        </span>
        <p className="ml-auto text-xs text-muted-foreground">
          Model và bộ phận nằm sẵn trong bản mô phỏng; ở đây chỉ đổi chỗ chấm học viên bấm.
        </p>
      </header>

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
        <div className="flex min-h-0 flex-1 flex-col gap-2 lg:flex-row">
          <section
            aria-label="Cấu trúc"
            className="flex max-h-96 min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card lg:max-h-none lg:w-72 lg:shrink-0"
          >
            <p className="flex h-10 items-center gap-1.5 px-4 text-xs font-semibold">
              Bộ phận <span className="font-mono text-muted-foreground">{components.length}</span>
            </p>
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
              onSelect={(id) => select(id === selectedId ? null : id)}
              onMove={() => {}}
              readOnly
            />
          </section>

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

          <section
            aria-label="Thuộc tính"
            className="flex min-h-0 flex-col gap-4 overflow-y-auto rounded-2xl border border-border bg-card p-4 lg:w-80 lg:shrink-0"
          >
            {selected && info ? (
              <>
                <div className="grid gap-1">
                  <h2 className="text-base font-semibold">{selected.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {info.zone === 'CABIN' ? 'Trong cabin' : 'Ngoài xe'} · {selected.nodes.length} mảnh
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {custom
                    ? 'Chấm trắng trên model là chỗ học viên bấm, bạn đã đặt tay. '
                    : `Chấm trắng trên model là chỗ học viên bấm, đang tự đặt như bản mô phỏng${
                        info.anchors.length > 1 ? ` (${info.anchors.length} chấm, kéo thì còn một)` : ''
                      }. `}
                  Kéo chấm trên bộ phận để đổi chỗ.
                  {info.zone === 'CABIN' ? ' Bộ phận trong cabin kéo xuyên vách được.' : ''}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => select(selected.id)}>
                    <Focus aria-hidden /> Nhìn bộ phận
                  </Button>
                  {custom ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={setAnchor.isPending}
                      onClick={() =>
                        setAnchor.mutate(
                          { componentId: selected.id, anchor: null },
                          {
                            onSuccess: () => toast.success('Chấm về chỗ tự tính.'),
                            onError: (error) => toast.error(authoringErrors(error).join(' ')),
                          },
                        )
                      }
                    >
                      <RotateCcw aria-hidden /> Về chỗ tự động
                    </Button>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Chọn một bộ phận trong cây hoặc trên model rồi kéo chấm trắng. Học viên bấm chấm này ở màn Tìm
                hiểu xe.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
