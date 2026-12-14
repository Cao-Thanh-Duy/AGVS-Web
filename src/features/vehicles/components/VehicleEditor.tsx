import { useIsMutating } from '@tanstack/react-query';
import {
  Box,
  Camera,
  Crosshair,
  Eye,
  EyeOff,
  Film,
  Home,
  ImagePlus,
  Layers,
  MousePointer2,
  Paintbrush,
  PanelLeft,
  PanelRight,
  Play,
  Plus,
  SquareMousePointer,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useBlocker } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { cn } from '@/shared/utils/cn';

import {
  authoringErrors,
  useActions,
  useActionTypes,
  useCreateComponent,
  useMoveComponents,
  useReadiness,
  useSetThumbnail,
  useTogglePiece,
  useVehicleModels,
} from '../api/authoringApi';
import { useActionDraft } from '../hooks/useActionDraft';
import { usePanelSize } from '../hooks/usePanelSize';
import { useShortcuts } from '../hooks/useShortcuts';
import type { ComponentAction, VehicleDetail, VehicleModel } from '../types';
import { firstBroken, newDraft, toDraft, topPieces } from '../utils/actionDraft';
import { PlaybackClock } from '../utils/actionTimeline';
import { pieceOwners } from '../utils/pieces';

import { ActionEditor } from './ActionEditor';
import { ActionList } from './ActionList';
import { ComponentPanel } from './ComponentPanel';
import { ComponentTree } from './ComponentTree';
import { EditorHeader, type EditorStage } from './EditorHeader';
import { EditorToolbar, ToolButton, type Tool } from './EditorToolbar';
import { ModelDialog } from './ModelDialog';
import type { ModelViewerHandle, PieceTone } from './ModelViewer';
import { NewComponentDialog } from './NewComponentDialog';
import { PieceList } from './PieceList';
import { PieceMenu } from './PieceMenu';
import { ResizeHandle } from './ResizeHandle';
import { Notice, ViewerPane } from './ViewerPane';

type Mode = 'parts' | 'actions';

/** Màn soạn: thanh công cụ ở trên, cây bên trái, model ở giữa, thuộc tính bên phải. */
export function VehicleEditor({ vehicle }: { vehicle: VehicleDetail }) {
  const viewer = useRef<ModelViewerHandle>(null);
  const form = useRef<HTMLFormElement>(null);
  const models = useVehicleModels(vehicle.id);
  const readiness = useReadiness(vehicle.id);
  const toggleNode = useTogglePiece(vehicle.id);
  const move = useMoveComponents(vehicle.id);
  const create = useCreateComponent(vehicle.id);
  const thumbnail = useSetThumbnail(vehicle.id);
  const actions = useActions(vehicle.id);
  const actionTypes = useActionTypes();
  const saving = useIsMutating() > 0;
  const [clock] = useState(() => new PlaybackClock());
  const action = useActionDraft(() => clock.stop());
  const left = usePanelSize('left', 272, 200, 480);
  const right = usePanelSize('right', 352, 288, 560);

  const [mode, setMode] = useState<Mode>('parts');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  const [naming, setNaming] = useState<{ parentId: string | null } | null>(null);
  const [leftTab, setLeftTab] = useState<'tree' | 'pieces'>('tree');
  const [picking, setPicking] = useState(false);
  const [showAssigned, setShowAssigned] = useState(true);
  const [hideAssigned, setHideAssigned] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  /** Hộp thêm bộ phận đầy đủ ô, chỉ dùng khi đang sử dụng: tên thôi thì máy chủ không nhận. */
  const [adding, setAdding] = useState<{ piece: string | null; parentId: string | null } | null>(null);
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
  const partIssues = useMemo(() => {
    const all = new Map<string, string>();
    for (const { field, message } of readiness.data?.issues ?? []) {
      const id = field.startsWith('components.') ? field.slice('components.'.length) : null;
      if (id) all.set(id, [all.get(id), message].filter(Boolean).join('. '));
    }
    return all;
  }, [readiness.data]);
  const ordered = useMemo(
    () => [...(actions.data ?? [])].sort((a, b) => a.displayOrder - b.displayOrder),
    [actions.data],
  );
  const ownActions = ordered.filter((a) => a.componentId === selectedId);
  const canAct = Boolean(model) && Boolean(actionTypes.data);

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

  /** Rời chỗ đang sửa sẽ bỏ phần chưa lưu nên hỏi trước; đồng ý thì đóng luôn hoạt động đang soạn. */
  function leave(run: () => void) {
    const go = () => {
      clock.stop();
      action.close();
      setPicking(false);
      setFocused(null);
      run();
    };
    if (dirty) setPending({ run: go });
    else go();
  }

  const select = (id: string | null) => id !== selectedId && leave(() => setSelectedId(id));

  function changeMode(next: Mode) {
    if (next !== mode) leave(() => setMode(next));
  }

  /** `place`: mở sẵn bước / chuyển động này (chỗ hỏng). */
  function editAction(
    next: ComponentAction | null,
    componentId: string,
    place?: { step: number; motion: number } | null,
  ) {
    leave(() => {
      setMode('actions');
      setSelectedId(componentId);
      const last = ordered.filter((a) => a.componentId === componentId).at(-1)?.displayOrder ?? -1;
      action.load(next ? toDraft(next) : newDraft(componentId, last + 1));
      if (place) action.focus(place);
    });
  }

  function openIssue(field: string) {
    const [kind, id = ''] = field.split('.');
    if (kind === 'model') setModelOpen(true);
    else if (kind === 'components') {
      if (mode === 'parts' && (!id || id === selectedId)) return;
      leave(() => {
        setMode('parts');
        if (id) setSelectedId(id);
      });
    } else if (kind === 'actions') {
      const broken = ordered.find((a) => a.id === id);
      if (broken) editAction(broken, broken.componentId, model && firstBroken(broken.steps, model));
    }
  }

  function openStage(stage: EditorStage, issue: string | null) {
    if (issue) openIssue(issue);
    else if (stage === 'model') setModelOpen(true);
    else changeMode(stage);
  }

  const showError = (error: unknown) => toast.error(authoringErrors(error).join(' '));

  function togglePiece(piece: string, componentId = selectedId) {
    const holder = componentId && toggleNode(componentId, piece, showError);
    if (holder) toast.error(`Mảnh này đã thuộc “${holder}”. Bỏ ở bộ phận đó trước.`);
  }

  const needsDetails = vehicle.status === 'ACTIVE';
  function addPart(parentId: string | null) {
    leave(() => {
      setMode('parts');
      setLeftTab('tree');
      if (!left.open) left.toggle();
      if (needsDetails) setAdding({ piece: null, parentId });
      else setNaming({ parentId });
    });
  }

  /** Chỉ cần tên: vị trí, chức năng điền ở cột phải, máy chủ đòi lúc đưa vào sử dụng. */
  async function createPart(name: string, parentId: string | null, piece: string | null) {
    try {
      const part = await create.mutateAsync({
        name,
        zone: 'EXTERIOR',
        location: '',
        function: '',
        highlightKey: '', // máy chủ tự sinh khoá
        displayOrder: Math.max(0, ...components.map((c) => c.displayOrder)) + 1,
        parentId,
        nodes: piece ? [piece] : [],
      });
      openPart(part.id, piece === null);
    } catch (error) {
      showError(error);
    }
  }

  /** Mở bộ phận vừa tạo; chưa có mảnh thì vào chế độ gán luôn. */
  function openPart(id: string, pick: boolean) {
    setMode('parts');
    setSelectedId(id);
    setFocused(null);
    setPicking(pick && Boolean(model));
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

  function onPick(piece: string | null, at?: { x: number; y: number }) {
    if (action.draft) {
      if (piece && action.pick === 'pieces') pickForMotion(piece);
      return;
    }
    if (picking) {
      if (piece) togglePiece(piece);
      return;
    }
    const owner = piece ? owners.get(piece) : undefined;
    if (owner) {
      setFocused(null);
      select(owner.componentId);
    }
    // Giữ bộ phận đang chọn để gán được mảnh vừa bấm cho nó
    else {
      setFocused(piece);
      setMenuAt(at ?? null);
    }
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

  function play(fromStep = 0) {
    if (action.draft) {
      action.setPick(null);
      clock.play(action.draft.steps, fromStep);
    } else if (ownActions[0]) clock.play(ownActions[0].steps);
  }

  const takeView = () => {
    const view = viewer.current?.view();
    if (view && action.draft?.steps[action.open.step])
      action.editStep(action.open.step, { camera: view }, 'camera');
  };
  const startPicking = (on: boolean) => {
    setPicking(on);
    setFocused(null);
  };

  const unsaved = action.dirty
    ? `Hoạt động “${action.draft?.title || 'chưa đặt tên'}” có thay đổi chưa được lưu.`
    : `Chữ bạn vừa sửa ở “${selected?.name ?? ''}” chưa được lưu.`;
  const freePiece = focused && !owners.has(focused) ? focused : null;
  const shownPieces = motionPieces ?? (focused ? [focused] : (selected?.nodes ?? []));
  const editing = action.draft && selected && model ? action.draft : null;

  const modes: Tool[] = [
    {
      id: 'mode-parts',
      label: 'Bộ phận',
      icon: Layers,
      keys: '1',
      pressed: mode === 'parts',
      run: () => changeMode('parts'),
    },
    {
      id: 'mode-actions',
      label: 'Hoạt động',
      icon: Film,
      keys: '2',
      pressed: mode === 'actions',
      run: () => changeMode('actions'),
    },
  ];
  const partTools: Tool[] = [
    {
      id: 'select',
      label: 'Chọn',
      icon: MousePointer2,
      keys: 'V',
      pressed: !picking,
      disabled: !model,
      run: () => startPicking(false),
    },
    {
      id: 'assign',
      label: 'Gán mảnh',
      icon: SquareMousePointer,
      keys: 'G',
      pressed: picking,
      disabled: !model || !selected,
      run: () => startPicking(!picking),
    },
    {
      id: 'add-part',
      label: 'Thêm bộ phận',
      icon: Plus,
      keys: 'N',
      run: () => addPart(null),
    },
  ];
  const actionTools: Tool[] = [
    {
      id: 'add-action',
      label: 'Thêm hoạt động',
      icon: Plus,
      keys: 'N',
      disabled: !canAct || !selected,
      run: () => selected && editAction(null, selected.id),
    },
    {
      id: 'view',
      label: 'Lấy góc nhìn cho bước',
      icon: Camera,
      keys: 'C',
      disabled: !editing,
      run: takeView,
    },
    {
      id: 'play',
      label: 'Chạy thử',
      icon: Play,
      keys: 'Space',
      disabled: !model || !(editing || ownActions.length > 0),
      run: () => (clock.get().total > 0 ? clock.toggle() : play()),
    },
  ];
  const viewTools: Tool[] = [
    {
      id: 'home',
      label: 'Về góc mở đầu',
      icon: Home,
      iconOnly: true,
      disabled: !model,
      run: () => viewer.current?.focus([]),
    },
    {
      id: 'focus',
      label: 'Phóng tới phần đang chọn',
      icon: Crosshair,
      keys: 'F',
      iconOnly: true,
      disabled: shownPieces.length === 0,
      run: () => viewer.current?.focus(shownPieces),
    },
    ...(editing
      ? []
      : [
          {
            id: 'paint',
            label: 'Tô màu mảnh đã gán',
            icon: Paintbrush,
            iconOnly: true,
            pressed: showAssigned,
            run: () => setShowAssigned((v) => !v),
          },
          {
            id: 'hide',
            label: 'Ẩn mảnh đã gán',
            icon: hideAssigned ? EyeOff : Eye,
            iconOnly: true,
            pressed: hideAssigned,
            run: () => setHideAssigned((v) => !v),
          },
          {
            id: 'thumbnail',
            label: 'Đặt góc đang xem làm ảnh đại diện',
            icon: ImagePlus,
            iconOnly: true,
            disabled: !model || thumbnail.isPending,
            run: () => model && void takeThumbnail(model, false),
          },
        ]),
  ];
  const groups = [mode === 'parts' ? partTools : actionTools, viewTools];
  useShortcuts(modes, mode === 'parts' ? partTools : actionTools, viewTools, [
    { keys: 'Ctrl+S', run: () => form.current?.requestSubmit() },
  ]);

  return (
    <div className="flex flex-col gap-2 lg:-mb-5 lg:h-[calc(100dvh-6.25rem)] lg:min-h-[34rem]">
      <EditorHeader
        vehicle={vehicle}
        readiness={readiness.data}
        actionCount={ordered.length}
        stage={mode}
        saving={saving}
        dirty={dirty}
        onStage={openStage}
        onOpenIssue={openIssue}
      />
      <EditorToolbar
        start={
          <div className="flex shrink-0 gap-0.5 rounded-xl bg-muted/60">
            {modes.map((t) => (
              <ToolButton key={t.id} tool={t} />
            ))}
          </div>
        }
        groups={groups}
        end={
          <>
            <ToolButton
              tool={{
                id: 'model',
                label: model ? `Model bản ${model.version}` : 'Tải model',
                icon: Box,
                // Đang soạn hoạt động thì khoá: đổi model giữa chừng làm tên mảnh trong bản nháp lệch
                disabled: Boolean(editing),
                run: () => setModelOpen(true),
              }}
            />
            <span className="hidden lg:flex">
              <ToolButton
                tool={{
                  id: 'left',
                  label: left.open ? 'Gập cột trái' : 'Mở cột trái',
                  icon: PanelLeft,
                  iconOnly: true,
                  run: left.toggle,
                }}
              />
              <ToolButton
                tool={{
                  id: 'right',
                  label: right.open ? 'Gập cột phải' : 'Mở cột phải',
                  icon: PanelRight,
                  iconOnly: true,
                  run: right.toggle,
                }}
              />
            </span>
          </>
        }
      />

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
            <SideTab
              label="Bộ phận"
              count={components.length}
              active={leftTab === 'tree'}
              onClick={() => setLeftTab('tree')}
            />
            <SideTab
              label="Mảnh chưa gán"
              count={unassigned.length}
              active={leftTab === 'pieces'}
              onClick={() => setLeftTab('pieces')}
            />
          </div>
          {leftTab === 'tree' ? (
            <ComponentTree
              components={components}
              selectedId={selectedId}
              issues={partIssues}
              actions={mode === 'actions' ? ordered : null}
              openActionId={editing?.id ?? null}
              onOpenAction={(a) => a.id !== editing?.id && editAction(a, a.componentId)}
              naming={naming}
              onNamed={(name) => {
                const parentId = naming?.parentId ?? null;
                setNaming(null);
                if (name) void createPart(name, parentId, null);
              }}
              onAddInside={addPart}
              onSelect={select}
              onMove={(items) => move.mutate(items, { onError: showError })}
            />
          ) : (
            <PieceList
              pieces={unassigned}
              hasModel={Boolean(model)}
              focused={focused}
              onFocus={(p) => {
                setFocused(p);
                setMenuAt(null);
                viewer.current?.focus([p]);
              }}
            />
          )}
        </section>
        {left.open ? <ResizeHandle panel={left} side="left" label="Bề rộng cột trái" /> : null}

        <ViewerPane
          ref={viewer}
          vehicleId={vehicle.id}
          model={model}
          pending={models.isPending}
          error={models.error}
          onRetry={() => void models.refetch()}
          onUpload={() => setModelOpen(true)}
          highlighted={picking || action.pick !== null}
          toneOf={toneOf}
          onPick={onPick}
          onPoint={
            action.pick === 'pivot'
              ? (point) => {
                  action.editMotion({ params: { ...action.motion?.params, pivot: point } }, 'params.pivot');
                  action.setPick(null);
                }
              : null
          }
          clock={clock}
          guide={editing ? action.motion : null}
          // Bản model chưa có ảnh đại diện thì chụp góc mở đầu, người soạn không phải nhớ làm
          onReady={() => {
            if (model && !model.hasThumbnail) void takeThumbnail(model, true);
          }}
        >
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
            <PieceMenu
              key={freePiece}
              piece={freePiece}
              at={menuAt}
              components={components}
              selected={selected}
              busy={create.isPending}
              needsDetails={needsDetails}
              onAssign={(id) => {
                togglePiece(freePiece, id);
                setFocused(null);
                select(id);
              }}
              onCreate={(name) => leave(() => void createPart(name, null, freePiece))}
              onOpenDetails={() => leave(() => setAdding({ piece: freePiece, parentId: null }))}
              onClose={() => setFocused(null)}
            />
          ) : null}
        </ViewerPane>

        {right.open ? <ResizeHandle panel={right} side="right" label="Bề rộng cột phải" /> : null}
        <section
          aria-label="Thuộc tính"
          className={cn(
            'flex min-h-0 flex-col overflow-y-auto rounded-2xl border border-border bg-card lg:w-(--right) lg:shrink-0',
            !right.open && 'lg:hidden',
          )}
        >
          {editing && selected && model ? (
            <ActionEditor
              key={editing.id ?? 'new'}
              formRef={form}
              vehicleId={vehicle.id}
              component={selected}
              components={components}
              model={model}
              types={actionTypes.data ?? []}
              editor={action}
              getView={() => viewer.current?.view() ?? null}
              onLook={(view) => viewer.current?.look(view)}
              getBounds={(pieces) => viewer.current?.bounds(pieces) ?? null}
              onPlay={play}
              onClose={() => leave(() => undefined)}
            />
          ) : !selected ? (
            <p className="p-4 text-sm text-muted-foreground">
              {components.length === 0
                ? 'Bấm một mảnh trên model rồi đặt tên để có bộ phận đầu tiên.'
                : mode === 'parts'
                  ? 'Chọn một bộ phận trong cây hoặc trên model để sửa.'
                  : 'Chọn bộ phận cần hoạt động trong cây hoặc trên model.'}
            </p>
          ) : mode === 'parts' ? (
            <ComponentPanel
              key={selected.id}
              formRef={form}
              vehicle={vehicle}
              component={selected}
              picking={picking}
              onPickingChange={startPicking}
              onRemovePiece={togglePiece}
              onDirtyChange={setDirty}
              onClose={() => select(null)}
              onDeleted={() => {
                clock.stop();
                setSelectedId(null);
                setPicking(false);
              }}
              actionCount={ownActions.length}
              onOpenActions={() => changeMode('actions')}
            />
          ) : (
            <div className="grid content-start gap-4 p-4">
              <h2 className="text-base font-semibold break-words">{selected.name}</h2>
              <ActionList
                vehicleId={vehicle.id}
                actions={ownActions}
                hasModel={canAct}
                onPlay={(a) => clock.play(a.steps)}
                onEdit={(a) => editAction(a, a.componentId)}
                onCreate={() => editAction(null, selected.id)}
              />
            </div>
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
        parentId={adding?.parentId ?? null}
        piece={adding?.piece ?? null}
        onOpenChange={(open) => !open && setAdding(null)}
        onCreated={(id) => openPart(id, !adding?.piece)}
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
    </div>
  );
}

function SideTab({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'h-8 min-w-0 flex-1 cursor-pointer truncate rounded-xl px-2 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active ? 'bg-muted' : 'text-muted-foreground hover:bg-muted/60',
      )}
    >
      {label} <span className="font-mono font-normal text-muted-foreground">{count}</span>
    </button>
  );
}
