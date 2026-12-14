import {
  ArrowLeft,
  Box,
  Camera,
  Crosshair,
  Eye,
  EyeOff,
  Home,
  LoaderCircle,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useBlocker, useParams } from 'react-router';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/features/portal';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { StateBox } from '@/shared/components/StateBox';
import { ROUTES } from '@/shared/constants/routes';
import { describeApiError } from '@/shared/utils/apiErrors';
import { cn } from '@/shared/utils/cn';

import {
  authoringErrors,
  modelFilePath,
  useActions,
  useActionTypes,
  useMoveComponents,
  useReadiness,
  useSetThumbnail,
  useTogglePiece,
  useVehicleModels,
} from '../api/authoringApi';
import { useVehicle } from '../api/vehiclesApi';
import { ActionEditor } from '../components/ActionEditor';
import { ActionList } from '../components/ActionList';
import { ComponentPanel, type PanelTab } from '../components/ComponentPanel';
import { ComponentTree } from '../components/ComponentTree';
import { ModelDialog } from '../components/ModelDialog';
import type { ModelViewerHandle, PieceTone } from '../components/ModelViewer';
import { NewComponentDialog } from '../components/NewComponentDialog';
import { PieceList } from '../components/PieceList';
import { PlaybackBar } from '../components/PlaybackBar';
import { PublishControl } from '../components/PublishControl';
import { VehicleStatusBadge } from '../components/VehicleStatusBadge';
import { useActionDraft } from '../hooks/useActionDraft';
import { isUploaded, nounOf, type ComponentAction, type VehicleDetail, type VehicleModel } from '../types';
import { firstBroken, newDraft, toDraft, topPieces } from '../utils/actionDraft';
import { PlaybackClock } from '../utils/actionTimeline';
import { pieceOwners } from '../utils/pieces';

// three.js nặng: chỉ nạp khi mở màn soạn
const ModelViewer = lazy(() => import('../components/ModelViewer').then((m) => ({ default: m.ModelViewer })));

/** Màn soạn phương tiện tự thêm (contract.54): cây bộ phận · model 3D · chi tiết. */
export function VehicleEditorPage() {
  const { id = '' } = useParams();
  const vehicle = useVehicle(id);
  const uploaded = vehicle.data ? isUploaded(vehicle.data) : false;

  if (vehicle.isPending)
    return (
      <StateBox>
        <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải…
      </StateBox>
    );
  if (vehicle.isError)
    return (
      <StateBox tone="error">
        {describeApiError(vehicle.error)}
        <Button variant="outline" size="sm" onClick={() => void vehicle.refetch()}>
          <RotateCcw aria-hidden /> Thử lại
        </Button>
      </StateBox>
    );
  // Phương tiện có sẵn không soạn được ở đây: về trang thông tin của nó
  if (!uploaded) return <Navigate to={`${ROUTES.vehicles}?vehicle=${id}`} replace />;
  return <Editor vehicle={vehicle.data} />;
}

function Editor({ vehicle }: { vehicle: VehicleDetail }) {
  const viewer = useRef<ModelViewerHandle>(null);
  const models = useVehicleModels(vehicle.id);
  const readiness = useReadiness(vehicle.id);
  const toggleNode = useTogglePiece(vehicle.id);
  const move = useMoveComponents(vehicle.id);
  const thumbnail = useSetThumbnail(vehicle.id);
  const actions = useActions(vehicle.id);
  const actionTypes = useActionTypes();
  const [clock] = useState(() => new PlaybackClock());
  const action = useActionDraft(() => clock.stop());

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [showAssigned, setShowAssigned] = useState(true);
  const [hideAssigned, setHideAssigned] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [adding, setAdding] = useState<{ piece: string | null } | null>(null);
  const [panelTab, setPanelTab] = useState<PanelTab>('info');
  const [textDirty, setDirty] = useState(false);
  const dirty = textDirty || action.dirty;
  /** Việc chờ người dùng đồng ý bỏ phần chữ chưa lưu. */
  const [pending, setPending] = useState<{ run: () => void } | null>(null);

  const components = vehicle.components;
  const model = models.data?.find((m) => m.id === vehicle.currentModelId);
  const selected = components.find((c) => c.id === selectedId) ?? null;
  const owners = useMemo(() => pieceOwners(model?.nodes ?? [], components), [model, components]);
  const unassigned = useMemo(
    () => (model?.nodes ?? []).filter((n) => n.hasMesh && !owners.has(n.name)).map((n) => n.name),
    [model, owners],
  );
  const partIssues = useMemo(
    () =>
      new Map(
        (readiness.data?.issues ?? [])
          .filter((i) => i.field.startsWith('components.'))
          .map((i) => [i.field.slice('components.'.length), i.message]),
      ),
    [readiness.data],
  );

  const ownActions = (actions.data ?? [])
    .filter((a) => a.componentId === selectedId)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  /** Đang soạn hoạt động thì chỉ tô mảnh của chuyển động đang mở. */
  // So theo nội dung: mỗi lần sửa bản nháp là một mảng mới, tô lại cả model là chậm với F16D
  const motionKey = action.draft ? (action.motion?.nodes ?? []).join('\n') : null;
  const motionPieces = useMemo(
    () => (motionKey === null ? null : motionKey.split('\n').filter(Boolean)),
    [motionKey],
  );
  const toneOf = useCallback(
    (piece: string): PieceTone => {
      if (motionPieces) return motionPieces.includes(piece) ? 'selected' : 'plain';
      const owner = owners.get(piece)?.componentId;
      if (piece === focused || (owner && owner === selectedId)) return 'selected';
      if (!owner) return 'plain';
      if (hideAssigned) return 'hidden';
      return showAssigned ? 'assigned' : 'plain';
    },
    [owners, focused, selectedId, hideAssigned, showAssigned, motionPieces],
  );

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  /** Đổi bộ phận đang sửa sẽ bỏ phần chữ chưa lưu nên hỏi trước. */
  const guarded = (run: () => void) => (dirty ? setPending({ run }) : run());

  function select(id: string) {
    setFocused(null);
    if (id === selectedId) return;
    guarded(() => {
      clock.stop();
      setSelectedId(id);
      setPicking(false);
    });
  }

  /** `place`: mở sẵn bước / chuyển động này (chỗ hỏng). */
  function editAction(
    next: ComponentAction | null,
    componentId: string,
    place?: { step: number; motion: number } | null,
  ) {
    guarded(() => {
      clock.stop();
      setPicking(false);
      setFocused(null);
      setPanelTab('actions');
      action.load(next ? toDraft(next) : newDraft(componentId, (ownActions.at(-1)?.displayOrder ?? -1) + 1));
      if (place) action.focus(place);
    });
  }

  const closeAction = () =>
    guarded(() => {
      clock.stop();
      action.close();
    });

  function openIssue(field: string) {
    const [kind, id = ''] = field.split('.');
    if (kind === 'model') setModelOpen(true);
    else if (kind === 'components') select(id);
    else if (kind === 'actions') {
      const broken = actions.data?.find((a) => a.id === id);
      if (!broken) return;
      setSelectedId(broken.componentId);
      editAction(broken, broken.componentId, model && firstBroken(broken.steps, model));
    }
  }

  const showError = (error: unknown) => toast.error(authoringErrors(error).join(' '));

  function togglePiece(piece: string) {
    const holder = selectedId && toggleNode(selectedId, piece, showError);
    if (holder) toast.error(`Mảnh này đã thuộc “${holder}”. Bỏ ở bộ phận đó trước.`);
  }

  /** Bấm mảnh cho chuyển động đang mở: bấm lại thì bỏ. */
  function pickForMotion(piece: string) {
    const pieces = action.motion?.nodes ?? [];
    const next = pieces.includes(piece)
      ? pieces.filter((p) => p !== piece)
      : topPieces([...pieces, piece], model?.nodes ?? []);
    if (!pieces.includes(piece) && !next.includes(piece))
      toast.info('Mảnh này đã đi theo mảnh cha đang chọn.');
    action.editMotion({ nodes: next }, 'nodes');
  }

  function onPick(piece: string | null) {
    if (action.draft) {
      if (piece && action.pick === 'pieces') pickForMotion(piece);
      return;
    }
    if (picking) {
      if (piece) togglePiece(piece);
      return;
    }
    const owner = piece ? owners.get(piece) : undefined;
    if (owner) select(owner.componentId);
    // Giữ bộ phận đang chọn để gán được mảnh vừa bấm cho nó
    else setFocused(piece);
  }

  async function takeThumbnail(of: VehicleModel, quiet: boolean) {
    const image = await viewer.current?.capture();
    if (!image) return;
    try {
      await thumbnail.mutateAsync({ modelId: of.id, image });
      if (!quiet) toast.success('Đã đổi ảnh đại diện.');
    } catch (error) {
      if (!quiet) showError(error);
    }
  }

  const unsaved = action.dirty
    ? `Hoạt động “${action.draft?.title || 'chưa đặt tên'}” có thay đổi chưa được lưu.`
    : `Chữ bạn vừa sửa ở “${selected?.name ?? ''}” chưa được lưu.`;
  const freePiece = focused && !owners.has(focused) ? focused : null;
  const shownPieces = motionPieces ?? (focused ? [focused] : (selected?.nodes ?? []));
  const editing = action.draft && selected && model ? action.draft : null;

  return (
    <>
      <Link
        to={`${ROUTES.vehicles}?vehicle=${vehicle.id}`}
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Thông tin {nounOf(vehicle)}
      </Link>
      <PageHeader
        title={vehicle.name}
        titleAddon={<VehicleStatusBadge status={vehicle.status} />}
        actions={
          // Đang soạn hoạt động thì cất hai nút này: đổi model giữa chừng làm tên mảnh trong bản nháp lệch
          editing ? null : (
            <>
              <Button variant="outline" onClick={() => setModelOpen(true)}>
                <Box aria-hidden /> Model
                {model ? <Badge variant="secondary">Bản {model.version}</Badge> : null}
              </Button>
              <PublishControl vehicle={vehicle} readiness={readiness.data} onOpenIssue={openIssue} />
            </>
          )
        }
      />

      <div
        className={cn(
          'grid gap-4 lg:h-[calc(100dvh-13.5rem)] lg:min-h-[32rem]',
          editing ? 'lg:grid-cols-[minmax(0,1fr)_27rem]' : 'lg:grid-cols-[17rem_minmax(0,1fr)_21rem]',
        )}
      >
        <section
          aria-label="Cây bộ phận"
          className={cn(
            'flex max-h-96 min-h-0 flex-col overflow-hidden rounded-3xl border border-border bg-card lg:max-h-none',
            editing && 'hidden',
          )}
        >
          <ComponentTree
            components={components}
            selectedId={selectedId}
            issues={partIssues}
            onSelect={select}
            onAdd={() => guarded(() => setAdding({ piece: null }))}
            onMove={(items) => move.mutate(items, { onError: showError })}
          />
        </section>

        <section
          aria-label="Model 3D"
          className={cn(
            'relative h-[24rem] min-w-0 overflow-hidden rounded-3xl border bg-[radial-gradient(70%_55%_at_50%_60%,var(--p-card),var(--p-surface))] lg:h-auto',
            picking || action.pick ? 'border-brand' : 'border-border',
          )}
        >
          {model ? (
            <>
              <Suspense fallback={<Centered />}>
                <ModelViewer
                  ref={viewer}
                  path={modelFilePath(vehicle.id, model.id)}
                  toneOf={toneOf}
                  onPick={onPick}
                  onPoint={
                    action.pick === 'pivot'
                      ? (point) => {
                          action.editMotion(
                            { params: { ...action.motion?.params, pivot: point } },
                            'params.pivot',
                          );
                          action.setPick(null);
                        }
                      : null
                  }
                  clock={clock}
                  guide={editing ? action.motion : null}
                  // Bản model chưa có ảnh đại diện thì chụp góc mở đầu, người soạn không phải nhớ làm
                  onReady={() => {
                    if (!model.hasThumbnail) void takeThumbnail(model, true);
                  }}
                />
              </Suspense>
              <div
                role="toolbar"
                aria-label="Khung 3D"
                className="absolute top-3 right-3 flex gap-1 rounded-full border border-border bg-card p-1"
              >
                <ToolButton label="Về góc mở đầu" onClick={() => viewer.current?.focus([])}>
                  <Home aria-hidden />
                </ToolButton>
                <ToolButton
                  label="Phóng tới phần đang chọn"
                  disabled={shownPieces.length === 0}
                  onClick={() => viewer.current?.focus(shownPieces)}
                >
                  <Crosshair aria-hidden />
                </ToolButton>
                {editing ? null : (
                  <>
                    <ToolButton
                      label="Tô màu mảnh đã gán"
                      pressed={showAssigned}
                      onClick={() => setShowAssigned((v) => !v)}
                    >
                      <span
                        className={cn(
                          'size-3.5 rounded-full border-2 border-chart-3',
                          showAssigned && 'bg-chart-3',
                        )}
                      />
                    </ToolButton>
                    <ToolButton
                      label="Ẩn mảnh đã gán"
                      pressed={hideAssigned}
                      onClick={() => setHideAssigned((v) => !v)}
                    >
                      {hideAssigned ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                    </ToolButton>
                    <ToolButton
                      label="Đặt góc đang xem làm ảnh đại diện"
                      disabled={thumbnail.isPending}
                      onClick={() => void takeThumbnail(model, false)}
                    >
                      <Camera aria-hidden />
                    </ToolButton>
                  </>
                )}
              </div>
              <PlaybackBar clock={clock} />
              {action.pick ? (
                <Notice>
                  <span>
                    {action.pick === 'pivot' ? 'Bấm vào chỗ làm tâm xoay' : 'Bấm mảnh để thêm, bấm lại để bỏ'}
                  </span>
                  <Button size="sm" onClick={() => action.setPick(null)}>
                    {action.pick === 'pivot' ? 'Huỷ' : 'Xong'}
                  </Button>
                </Notice>
              ) : picking && selected ? (
                <Notice>
                  <span>
                    Đang chọn mảnh cho <b>{selected.name}</b>
                  </span>
                  <Button size="sm" onClick={() => setPicking(false)}>
                    Xong
                  </Button>
                </Notice>
              ) : freePiece && !editing ? (
                <Notice>
                  <span className="max-w-56 truncate font-mono text-xs">{freePiece}</span>
                  {selected ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        togglePiece(freePiece);
                        setFocused(null);
                      }}
                    >
                      Gán vào <span className="max-w-32 truncate">“{selected.name}”</span>
                    </Button>
                  ) : null}
                  <Button size="sm" onClick={() => guarded(() => setAdding({ piece: freePiece }))}>
                    <Plus aria-hidden /> Tạo bộ phận
                  </Button>
                </Notice>
              ) : null}
            </>
          ) : models.isPending ? (
            <Centered />
          ) : (
            <div className="grid size-full place-items-center p-6 text-center">
              <div className="grid justify-items-center gap-3">
                <Box className="size-10 text-muted-foreground" aria-hidden />
                <p className="text-sm text-muted-foreground">
                  {models.isError
                    ? describeApiError(models.error)
                    : 'Chưa có model 3D. Tải file .glb để bắt đầu gán bộ phận.'}
                </p>
                <Button onClick={() => (models.isError ? void models.refetch() : setModelOpen(true))}>
                  {models.isError ? 'Thử lại' : 'Tải model'}
                </Button>
              </div>
            </div>
          )}
        </section>

        <section
          aria-label="Chi tiết"
          className="flex min-h-0 flex-col overflow-y-auto rounded-3xl border border-border bg-card"
        >
          {editing && selected && model ? (
            <ActionEditor
              key={editing.id ?? 'new'}
              vehicleId={vehicle.id}
              component={selected}
              components={components}
              model={model}
              types={actionTypes.data ?? []}
              editor={action}
              getView={() => viewer.current?.view() ?? null}
              onLook={(view) => viewer.current?.look(view)}
              getBounds={(pieces) => viewer.current?.bounds(pieces) ?? null}
              onPlay={(fromStep) => {
                action.setPick(null);
                clock.play(editing.steps, fromStep);
              }}
              onClose={closeAction}
            />
          ) : selected ? (
            <ComponentPanel
              key={selected.id}
              vehicle={vehicle}
              component={selected}
              picking={picking}
              onPickingChange={(next) => {
                setPicking(next);
                setFocused(null);
              }}
              onRemovePiece={togglePiece}
              onDirtyChange={setDirty}
              onClose={() =>
                guarded(() => {
                  setSelectedId(null);
                  setPicking(false);
                })
              }
              onDeleted={() => {
                clock.stop();
                setSelectedId(null);
                setPicking(false);
              }}
              tab={panelTab}
              onTabChange={setPanelTab}
              actionCount={ownActions.length}
              actions={
                <ActionList
                  vehicleId={vehicle.id}
                  actions={ownActions}
                  hasModel={Boolean(model) && Boolean(actionTypes.data)}
                  onPlay={(a) => {
                    setPicking(false);
                    clock.play(a.steps);
                  }}
                  onEdit={(a) => editAction(a, a.componentId)}
                  onCreate={() => editAction(null, selected.id)}
                />
              }
            />
          ) : (
            <PieceList
              pieces={unassigned}
              hasModel={Boolean(model)}
              focused={focused}
              onFocus={(p) => {
                setFocused(p);
                viewer.current?.focus([p]);
              }}
            />
          )}
        </section>
      </div>

      <ModelDialog
        vehicle={vehicle}
        models={models.data ?? []}
        open={modelOpen}
        onOpenChange={setModelOpen}
      />
      <NewComponentDialog
        vehicle={vehicle}
        open={adding !== null}
        parentId={selectedId}
        piece={adding?.piece ?? null}
        onOpenChange={(open) => !open && setAdding(null)}
        onCreated={(id) => {
          setSelectedId(id);
          setFocused(null);
          setPicking(!adding?.piece && Boolean(model)); // chưa có mảnh thì vào chế độ chọn mảnh luôn
        }}
      />
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title="Bỏ phần chưa lưu?"
        description={unsaved}
        confirmLabel="Bỏ thay đổi"
        cancelLabel="Quay lại sửa"
        destructive
        onConfirm={() => {
          setDirty(false);
          action.close();
          pending?.run();
        }}
      />
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title="Rời trang khi chưa lưu?"
        description={unsaved}
        confirmLabel="Bỏ thay đổi"
        cancelLabel="Ở lại"
        destructive
        onConfirm={() => blocker.proceed?.()}
      />
    </>
  );
}

function Centered() {
  return (
    <div className="grid size-full place-items-center" role="status">
      <LoaderCircle className="size-5 animate-spin text-muted-foreground" aria-label="Đang tải" />
    </div>
  );
}

function ToolButton({
  label,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      size="icon"
      variant="ghost"
      className={cn('size-8', pressed && 'bg-muted')}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="absolute inset-x-3 bottom-3 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-center gap-2 rounded-3xl border border-border bg-card py-2 pr-2 pl-4 text-sm"
    >
      {children}
    </div>
  );
}
