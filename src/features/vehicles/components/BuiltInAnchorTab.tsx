import { useQuery } from '@tanstack/react-query';
import { Focus, LoaderCircle, MapPin, RotateCcw } from 'lucide-react';
import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StateBox } from '@/shared/components/StateBox';
import { MEDIA } from '@/shared/constants/media';
import { cn } from '@/shared/utils/cn';

import { authoringErrors, useSetAnchor } from '../api/authoringApi';
import type { Vector, VehicleComponent, VehicleDetail } from '../types';
import { PlaybackClock } from '../utils/actionTimeline';

import type { AnchorTarget } from './AnchorMarker';
import type { ModelViewerHandle, PieceTone } from './ModelViewer';

const ModelViewer = lazy(() => import('./ModelViewer').then((m) => ({ default: m.ModelViewer })));

/** Một bộ phận trong `explore-parts.json` do Unity xuất: khu vực, tên node renderer trong GLB, chấm mặc định (hệ GLB). */
interface ExplorePart {
  zone: 'EXTERIOR' | 'CABIN';
  nodes: string[];
  anchors: Vector[];
}

type ExploreParts = Record<string, { parts: Record<string, ExplorePart> }>;

/** Bộ phận xe có sẵn khớp bộ phận Unity theo highlight key = Id trong danh mục Tìm hiểu. */
const keyOf = (c: VehicleComponent) => c.highlightKey ?? '';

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
 * W-04 tab Chấm trên model của 5 xe / thiết bị có sẵn (contract.64, Duy 18/12): model và chấm mặc định là đúng cảnh Tìm hiểu của Unity; kéo chấm
 * trên mảnh của bộ phận rồi thả ra thì lưu, Unity hiện một chấm ở đó thay các chấm tự đặt. Bộ phận ngừng dùng không có ở màn Tìm hiểu nên không
 * liệt kê.
 */
export function BuiltInAnchorTab({ vehicle }: { vehicle: VehicleDetail }) {
  const data = useExploreParts();
  const setAnchor = useSetAnchor(vehicle.id);
  const [clock] = useState(() => new PlaybackClock());
  const viewer = useRef<ModelViewerHandle>(null);
  const parts = data.data?.[vehicle.code]?.parts;

  const rows = useMemo(
    () =>
      parts
        ? vehicle.components
            .filter((c) => c.status === 'ACTIVE' && parts[keyOf(c)])
            .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name, 'vi'))
        : [],
    [parts, vehicle.components],
  );
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected = rows.find((c) => keyOf(c) === selectedKey) ?? null;
  const info = selected && parts ? parts[keyOf(selected)] : undefined;

  const ownerOf = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of rows)
      for (const n of parts?.[keyOf(c)]?.nodes ?? []) if (!map.has(n)) map.set(n, keyOf(c));
    return map;
  }, [rows, parts]);

  const toneOf = useCallback(
    (piece: string): PieceTone => (selectedKey && ownerOf.get(piece) === selectedKey ? 'selected' : 'plain'),
    [ownerOf, selectedKey],
  );

  function choose(key: string | null) {
    setSelectedKey(key);
    const nodes = key ? parts?.[key]?.nodes : undefined;
    if (nodes?.length) viewer.current?.focus(nodes);
  }

  const anchorTarget = useMemo<AnchorTarget | null>(() => {
    if (!selected || !info || !parts) return null;
    const component: VehicleComponent = selected;
    return {
      parts: rows.map((c) => ({ id: keyOf(c), nodes: parts[keyOf(c)]?.nodes ?? [] })),
      partId: keyOf(component),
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
  }, [selected, info, parts, rows]);

  if (data.isPending)
    return (
      <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground" role="status">
        <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang tải danh sách bộ phận…
      </p>
    );
  if (data.isError || !parts)
    return (
      <StateBox tone="error">
        Chưa có model của {vehicle.name} cho màn này. Tải lại trang; vẫn lỗi thì báo đội phát triển xuất lại
        model từ bản mô phỏng.
      </StateBox>
    );

  const zones: { zone: ExplorePart['zone']; label: string }[] = [
    { zone: 'EXTERIOR', label: 'Ngoài xe' },
    { zone: 'CABIN', label: 'Trong cabin' },
  ];
  const custom = selected?.anchor != null;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
      <div className="grid content-start gap-3">
        <p className="text-sm text-muted-foreground">
          Chọn bộ phận rồi kéo chấm trắng trên model. Học viên bấm chấm này ở màn Tìm hiểu xe trong bản mô
          phỏng.
        </p>
        <div className="max-h-[32rem] overflow-y-auto rounded-xl border">
          {zones.map(({ zone, label }) => {
            const list = rows.filter((c) => parts[keyOf(c)]?.zone === zone);
            if (list.length === 0) return null;
            return (
              <div key={zone}>
                <p className="sticky top-0 bg-card px-3 py-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {label}
                </p>
                <ul>
                  {list.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => choose(keyOf(c) === selectedKey ? null : keyOf(c))}
                        aria-pressed={keyOf(c) === selectedKey}
                        className={cn(
                          'flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted',
                          keyOf(c) === selectedKey && 'bg-muted font-medium',
                        )}
                      >
                        <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <span className="min-w-0 flex-1 truncate">{c.name}</span>
                        {c.anchor ? <Badge variant="secondary">Đặt tay</Badge> : null}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid content-start gap-3">
        <div className="relative h-[32rem] overflow-hidden rounded-xl border bg-muted/40">
          <Suspense
            fallback={
              <div className="grid size-full place-items-center text-sm text-muted-foreground">
                Đang tải model 3D…
              </div>
            }
          >
            <ModelViewer
              ref={viewer}
              path={MEDIA.explore.model(vehicle.code)}
              toneOf={toneOf}
              onPick={(piece) => {
                const key = piece ? ownerOf.get(piece) : undefined;
                if (key) setSelectedKey(key);
              }}
              clock={clock}
              anchor={anchorTarget}
            />
          </Suspense>
        </div>
        {selected ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">{selected.name}</span>
            <span className="text-muted-foreground">
              {custom
                ? '· chấm đặt tay'
                : `· chấm tự đặt như bản mô phỏng${info && info.anchors.length > 1 ? ` (${info.anchors.length} chấm, kéo thì còn một)` : ''}`}
              {info?.zone === 'CABIN' ? ' · trong cabin, kéo xuyên vách được' : ''}
            </span>
            <span className="flex-1" />
            <Button variant="outline" size="sm" onClick={() => choose(keyOf(selected))}>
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
                      onSuccess: () => toast.success(`${selected.name} về chấm tự đặt.`),
                      onError: (error) => toast.error(authoringErrors(error).join(' ')),
                    },
                  )
                }
              >
                <RotateCcw aria-hidden /> Về chỗ tự động
              </Button>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Bấm một bộ phận trong danh sách hoặc trên model.</p>
        )}
      </div>
    </div>
  );
}
