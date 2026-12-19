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
  Redo2,
  SlidersHorizontal,
  SquareMousePointer,
  Undo2,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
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
  useSetAnchor,
  useReadiness,
  useSetThumbnail,
  useTogglePiece,
  useVehicleModels,
} from '../api/authoringApi';
import { useSetComponentStatus } from '../api/vehiclesApi';
import { useActionDraft } from '../hooks/useActionDraft';
import { usePanelSize } from '../hooks/usePanelSize';
import { useShortcuts } from '../hooks/useShortcuts';
import { useUndoStack } from '../hooks/useUndoStack';
import {
  MAX_DEPTH,
  type ActionType,
  type ComponentAction,
  type ComponentTreeItem,
  type VehicleComponent,
  type VehicleDetail,
  type Vector,
  type VehicleModel,
} from '../types';
import {
  clipDuration,
  emptyStep,
  firstBroken,
  MAX_MOTIONS,
  newDraft,
  newMotion,
  presetOf,
  stateParts,
  toDraft,
  topPieces,
} from '../utils/actionDraft';
import { PlaybackClock } from '../utils/actionTimeline';
import { ACTION_TEMPLATES, type ActionTemplate } from '../utils/actionTemplates';
import { actionTool, byToolOrder } from '../utils/actionTools';
import { hiddenBy, isGroup, withDescendants } from '../utils/componentTree';
import { pieceOwners } from '../utils/pieces';

import { ActionEditor } from './ActionEditor';
import { ActionList } from './ActionList';
import { ComponentPanel, type ComponentPanelHandle } from './ComponentPanel';
import { ActionOutline } from './ActionOutline';
import { ComponentTree } from './ComponentTree';
import { EditorHeader, type EditorStage } from './EditorHeader';
import { EditorToolbar, ToolButton, type Tool } from './EditorToolbar';
import { ModelDialog } from './ModelDialog';
import type { ModelViewerHandle, PieceTone } from './ModelViewer';
import { NewComponentDialog } from './NewComponentDialog';
import { PieceList } from './PieceList';
import { PieceMenu } from './PieceMenu';
import { ResizeHandle } from './ResizeHandle';
import { Timeline } from './Timeline';
import { Notice, ViewerPane } from './ViewerPane';

type Mode = 'parts' | 'actions';

/** Màn soạn: thanh công cụ ở trên, cây bên trái, model ở giữa, thuộc tính bên phải. */
export function VehicleEditor({ vehicle, tabs }: { vehicle: VehicleDetail; tabs?: ReactNode }) {
  const viewer = useRef<ModelViewerHandle>(null);
  const form = useRef<HTMLFormElement>(null);
  const models = useVehicleModels(vehicle.id);
  const readiness = useReadiness(vehicle.id);
  const toggleNode = useTogglePiece(vehicle.id);
  const move = useMoveComponents(vehicle.id);
  const create = useCreateComponent(vehicle.id);
  const thumbnail = useSetThumbnail(vehicle.id);
  const actions = useActions(vehicle.id);
  const setShown = useSetComponentStatus(vehicle.id);
  const panel = useRef<ComponentPanelHandle>(null);
  const setAnchor = useSetAnchor(vehicle.id);
  const actionTypes = useActionTypes();
  const saving = useIsMutating() > 0;
  const [clock] = useState(() => new PlaybackClock());
  const action = useActionDraft(() => clock.stop());
  const left = usePanelSize('left', 272, 200, 480);
  const right = usePanelSize('right', 352, 288, 560);
  const bottom = usePanelSize('timeline', 172, 120, 400);

  const [mode, setMode] = useState<Mode>('parts');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  const [naming, setNaming] = useState<{ parentId: string | null } | null>(null);
  const [leftTab, setLeftTab] = useState<'tree' | 'pieces'>('tree');
  const [picking, setPicking] = useState(false);
  /** Kiểu chuyển động đang cầm: bấm mảnh kế tiếp là thêm. */
  const [tool, setTool] = useState<ActionType | null>(null);
  /** Mẫu đang cầm: bấm mảnh kế tiếp là có cả hoạt động. */
  const [template, setTemplate] = useState<ActionTemplate | null>(null);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const playing = useSyncExternalStore(clock.subscribe, () => clock.get().total > 0);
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
  const parts = useUndoStack(
    `${vehicle.currentModelId}:${components
      .map((c) => c.id)
      .sort()
      .join()}`,
  );
  const model = models.data?.find((m) => m.id === vehicle.currentModelId);
  const selected = components.find((c) => c.id === selectedId) ?? null;
  const owners = useMemo(() => pieceOwners(model?.nodes ?? [], components), [model, components]);
  const states = useMemo(() => stateParts(components, model), [components, model]);

  /** Bộ phận có clip trạng thái giữ mảnh vừa bấm; mảnh thuộc bộ phận con (tay nắm của cửa) thì lấy bộ phận cha gần nhất có clip. */
  function stateOf(piece: string) {
    let id = owners.get(piece)?.componentId ?? null;
    for (let level = 0; id && level <= MAX_DEPTH; level++) {
      const part = components.find((c) => c.id === id);
      const found = states.find((st) => st.key === part?.highlightKey);
      if (found) return { part, state: found };
      id = part?.parentId ?? null;
    }
    return null;
  }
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
  // Model theo quy ước (node P_): hoạt động là clip làm sẵn trong Blender, Web không soạn chuyển động (Duy 17/12) — chỉ chạy thử,
  // ngừng dùng / dùng lại, xoá. Model cũ không có clip vẫn soạn tay.
  const clipModel = Boolean(model?.parts.length);

  /** Đang soạn hoạt động thì chỉ tô mảnh của chuyển động đang mở. */
  // So theo nội dung: mỗi lần sửa bản nháp là một mảng mới, tô lại cả model là chậm với F16D
  const motionKey = action.draft ? (action.motion?.nodes ?? []).join('\n') : null;
  const motionPieces = useMemo(
    () => (motionKey === null ? null : motionKey.split('\n').filter(Boolean)),
    [motionKey],
  );
  // Chọn bộ phận nhóm (vd. Cửa hông) thì tô cả mảnh của các bộ phận con: nhóm không có mảnh riêng (Duy 18/12)
  const family = useMemo(() => withDescendants(components, selectedId), [components, selectedId]);
  // Mảnh của bộ phận lấy từ model theo quy ước đi theo file: gán tay thì lần lấy cấu trúc sau ghi đè
  const piecesFromModel = Boolean(selected && model?.parts.some((p) => p.code === selected.code));
  const toneOf = useCallback(
    (piece: string): PieceTone => {
      if (motionPieces) return motionPieces.includes(piece) ? 'selected' : 'plain';
      const owner = owners.get(piece)?.componentId;
      if (piece === focused || (owner && family.has(owner))) return 'selected';
      if (!owner) return 'plain';
      if (hideAssigned) return 'hidden';
      return showAssigned ? 'assigned' : 'plain';
    },
    [owners, focused, family, hideAssigned, showAssigned, motionPieces],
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
      setTool(null);
      setTemplate(null);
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

  /** Model theo quy ước: mở danh sách hoạt động của bộ phận thay vì màn soạn. */
  function openActionList(componentId: string) {
    leave(() => {
      setMode('actions');
      setSelectedId(componentId);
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
      if (broken && clipModel) openActionList(broken.componentId);
      else if (broken) editAction(broken, broken.componentId, model && firstBroken(broken.steps, model));
    }
  }

  function openStage(stage: EditorStage, issue: string | null) {
    if (issue) openIssue(issue);
    else if (stage === 'model') setModelOpen(true);
    else changeMode(stage);
  }

  const showError = (error: unknown) => toast.error(authoringErrors(error).join(' '));

  function togglePiece(piece: string, componentId = selectedId) {
    if (!componentId) return;
    const toggle = () => toggleNode(componentId, piece, showError);
    const holder = toggle();
    if (holder) toast.error(`Mảnh này đã thuộc “${holder}”. Bỏ ở bộ phận đó trước.`);
    else parts.push(toggle, toggle);
  }

  // Chấm ở Tìm hiểu xe (contract.63): chỉ khi bộ phận đang chọn hiện cho học viên và không đang gán mảnh / soạn hoạt động
  const anchorTarget = useMemo(
    () =>
      mode === 'parts' &&
      selected &&
      !picking &&
      !action.draft &&
      !hiddenBy(components, selected) &&
      !isGroup(components, selected) // nhóm không có chấm: chấm ở các bộ phận con
        ? {
            // Unity chỉ nhận bộ phận đang hiện: mảnh của bộ phận ẩn không thuộc ai, chấm tự tính cũng bỏ qua chúng
            parts: components.filter((c) => !hiddenBy(components, c)),
            partId: selected.id,
            anchor: selected.anchor ?? null,
            onMove: async (point: Vector) => {
              try {
                await setAnchor.mutateAsync({ componentId: selected.id, anchor: point });
                toast.success(`Đã đặt chấm của ${selected.name}.`);
              } catch (error) {
                showError(error);
                throw error;
              }
            },
          }
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setAnchor, showError đổi mỗi lần vẽ, không làm đổi chấm
    [mode, selected, picking, action.draft, components],
  );

  /** Hiện / ẩn bộ phận với học viên (contract.61): bật con thì máy chủ bật luôn các cấp cha. */
  async function toggleShown(c: VehicleComponent, show: boolean) {
    // Bộ phận đang mở ở cột phải: đi qua cột phải để chữ đang soạn được kiểm và lưu trước khi hiện
    if (panel.current && c.id === selectedId) return panel.current.setShown(show);
    try {
      await setShown.mutateAsync({ componentId: c.id, status: show ? 'ACTIVE' : 'RETIRED' });
      toast.success(show ? `Học viên thấy ${c.name}.` : `Đã ẩn ${c.name} với học viên.`);
    } catch (error) {
      showError(error);
    }
  }

  function moveParts(items: ComponentTreeItem[]) {
    const before = components.map((c) => ({
      componentId: c.id,
      parentId: c.parentId ?? null,
      displayOrder: c.displayOrder,
    }));
    const put = (to: ComponentTreeItem[]) => () => move.mutate(to, { onError: showError });
    put(items)();
    parts.push(put(before), put(items));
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

  /**
   * Thêm chuyển động bằng công cụ. Đang soạn thì vào bước đang mở; chưa mở hoạt động nào thì tạo mới cho bộ phận giữ mảnh đó.
   * `piece` null: kiểu không cần mảnh (Rung cả model, animation có sẵn).
   */
  function addMotion(type: ActionType, piece: string | null) {
    if (!model) return;
    setTool(null);
    const held = type.code === 'STATE' && piece ? stateOf(piece) : null;
    if (type.code === 'STATE' && !held)
      return void toast.info(
        states.length === 0
          ? 'Model chưa có bộ phận nào có clip trạng thái. Bấm “Lấy cấu trúc từ model” ở hộp Model.'
          : 'Mảnh này không thuộc bộ phận có clip trạng thái (cửa, chốt, cần gạt…).',
      );
    const componentId =
      action.draft?.componentId ?? held?.part?.id ?? (piece ? owners.get(piece)?.componentId : selectedId);
    const part = components.find((c) => c.id === componentId);
    if (!part)
      return void toast.info(
        piece
          ? 'Mảnh này chưa thuộc bộ phận nào. Sang Bộ phận gán mảnh trước.'
          : 'Chọn bộ phận trong cây trước.',
      );
    const pieces = piece && type.requiresNodes ? [piece] : [];
    const added = newMotion(
      type,
      pieces,
      presetOf(type.code, {
        box: viewer.current?.bounds(pieces) ?? null,
        name: part.name,
        clips: model.clips,
        state: held?.state,
      }),
    );
    const title =
      `${actionTool(type.code, type.name).short} ${(held?.state.name ?? part.name).toLowerCase()}`.slice(
        0,
        100,
      );
    const motion = { ...added, durationSec: clipDuration(added, model.clips) ?? added.durationSec };
    if (action.draft) {
      const index = Math.min(Math.max(action.open.step, 0), action.draft.steps.length - 1);
      const motions = action.draft.steps[index]?.motions ?? [];
      if (motions.length >= MAX_MOTIONS)
        return void toast.info(`Mỗi bước tối đa ${MAX_MOTIONS} chuyển động.`);
      action.edit({
        title: action.draft.title || title,
        steps: action.draft.steps.map((s, i) => (i === index ? { ...s, motions: [...motions, motion] } : s)),
      });
      action.focus({ step: index, motion: motions.length });
      return;
    }
    const last = ordered.filter((a) => a.componentId === part.id).at(-1)?.displayOrder ?? -1;
    setSelectedId(part.id);
    action.start({
      ...newDraft(part.id, last + 1),
      title,
      steps: [{ ...emptyStep(), motions: [motion] }],
    });
    action.focus({ step: 0, motion: 0 });
  }

  /** Dựng hoạt động từ mẫu cho bộ phận giữ mảnh vừa bấm. */
  function buildFrom(from: ActionTemplate, piece: string) {
    const part = components.find((c) => c.id === owners.get(piece)?.componentId);
    if (!part) return void toast.info('Mảnh này chưa thuộc bộ phận nào. Sang Bộ phận gán mảnh trước.');
    const box = viewer.current?.bounds([piece]);
    const whole = viewer.current?.bounds((model?.nodes ?? []).map((n) => n.name));
    if (!box || !whole) return;
    const last = ordered.filter((a) => a.componentId === part.id).at(-1)?.displayOrder ?? -1;
    const { title, steps } = from.build({
      types: actionTypes.data ?? [],
      piece,
      box,
      whole,
      name: part.name.toLowerCase(),
    });
    setTemplate(null);
    setSelectedId(part.id);
    action.start({ ...newDraft(part.id, last + 1), title: title.slice(0, 100), steps });
    action.focus({ step: 0, motion: 0 });
  }

  /** Bấm mảnh khi đang soạn: mở chuyển động của mảnh đó ở bước đang mở. */
  function openMotionOf(piece: string) {
    const chain: string[] = [];
    const parentOf = new Map(model?.nodes.map((n) => [n.name, n.parent ?? null]));
    for (let at: string | null | undefined = piece; at && !chain.includes(at); at = parentOf.get(at))
      chain.push(at);
    const motions = action.draft?.steps[action.open.step]?.motions ?? [];
    const found = motions.findIndex((m) => m.nodes?.some((n) => chain.includes(n)));
    if (found >= 0) action.focus({ step: action.open.step, motion: found });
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
    if (tool) {
      if (piece) addMotion(tool, piece);
      return;
    }
    if (template) {
      if (piece) buildFrom(template, piece);
      return;
    }
    if (action.draft) {
      if (piece && action.pick === 'pieces') pickForMotion(piece);
      else if (piece) openMotionOf(piece);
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
  const shownPieces =
    motionPieces ??
    (focused ? [focused] : components.filter((c) => family.has(c.id)).flatMap((c) => c.nodes ?? []));
  const editing = action.draft && selected && model ? action.draft : null;

  const dragHint =
    action.motion?.typeCode === 'TRANSLATE' && !action.motion.params?.toM
      ? 'Kéo mũi tên trên model tới chỗ cần. Giữ Shift để kéo mịn.'
      : action.motion?.typeCode === 'ROTATE' && !action.motion.params?.toDeg
        ? 'Bấm chấm ở mép làm bản lề, rồi kéo vòng để xoay. Giữ Shift để kéo mịn.'
        : null;

  const modes: Tool[] = [
    {
      id: 'mode-parts',
      short: 'Bộ phận',
      label: 'Bộ phận',
      icon: Layers,
      keys: '1',
      pressed: mode === 'parts',
      run: () => changeMode('parts'),
    },
    {
      id: 'mode-actions',
      short: 'Hoạt động',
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
      short: 'Chọn',
      label: 'Chọn',
      icon: MousePointer2,
      keys: 'V',
      pressed: !picking,
      disabled: !model,
      run: () => startPicking(false),
    },
    {
      id: 'assign',
      short: 'Gán mảnh',
      label: 'Gán mảnh',
      icon: SquareMousePointer,
      keys: 'G',
      pressed: picking,
      disabled: !model || !selected || piecesFromModel,
      run: () => startPicking(!picking),
    },
    {
      id: 'add-part',
      short: 'Bộ phận mới',
      label: 'Thêm bộ phận',
      icon: Plus,
      keys: 'N',
      run: () => addPart(null),
    },
  ];
  /** Kiểu chọn được khi soạn; Tô sáng, Nhãn chữ (selectable = false) chỉ còn để phát dữ liệu cũ. */
  const motionTypes = (actionTypes.data ?? []).filter((type) => type.selectable !== false).sort(byToolOrder);
  const advancedTypes = motionTypes.filter((type) => actionTool(type.code, type.name).advanced);
  function typeTool(type: ActionType): Tool {
    const { short, icon, keys } = actionTool(type.code, type.name);
    const noClip = type.code === 'CLIP' && !model?.clips.length;
    const noState = type.code === 'STATE' && states.length === 0;
    return {
      id: type.code,
      label: noClip
        ? 'Model này không có animation'
        : noState
          ? 'Model chưa có bộ phận có clip trạng thái: bấm “Lấy cấu trúc từ model” ở hộp Model'
          : type.name,
      short,
      icon,
      keys,
      pressed: tool?.code === type.code,
      disabled: !model || noClip || noState,
      run: () => {
        clock.stop();
        action.setPick(null);
        setTemplate(null);
        // Trạng thái không lưu mảnh nhưng vẫn bấm trên model để chọn bộ phận
        if (type.requiresNodes || type.code === 'STATE') setTool(tool?.code === type.code ? null : type);
        else addMotion(type, null);
      },
    };
  }
  const motionTools: Tool[] = [
    {
      id: 'select-motion',
      label: 'Chọn',
      short: 'Chọn',
      icon: MousePointer2,
      keys: 'V',
      pressed: !tool && !template,
      disabled: !model,
      run: () => {
        setTool(null);
        setTemplate(null);
      },
    },
    ...motionTypes.filter((type) => !actionTool(type.code, type.name).advanced).map(typeTool),
    ...(advancedTypes.length > 0
      ? [
          {
            id: 'advanced-motions',
            short: 'Nâng cao',
            label: 'Chuyển động tự nhập số (xoay, trượt, rung, animation)',
            icon: SlidersHorizontal,
            pressed: advancedTypes.some((t) => t.code === tool?.code),
            disabled: !model,
            run: () => setAdvancedOpen(true),
            menu: {
              open: advancedOpen,
              onOpenChange: setAdvancedOpen,
              items: advancedTypes.map((type) => {
                const t = typeTool(type);
                // Trong menu ghi tên kiểu; lý do không dùng được đã nằm ở nút bị khoá
                return { id: t.id, label: type.name, icon: t.icon, disabled: t.disabled, run: t.run };
              }),
            },
          } satisfies Tool,
        ]
      : []),
  ];
  const actionTools: Tool[] = [
    {
      id: 'add-action',
      short: 'Hoạt động mới',
      label: 'Thêm hoạt động',
      icon: Plus,
      keys: 'N',
      disabled: !canAct,
      run: () => setTemplatesOpen(true),
      menu: {
        open: templatesOpen,
        onOpenChange: setTemplatesOpen,
        items: [
          // Model theo quy ước: hoạt động nháp đã sinh khi lấy cấu trúc, mẫu nhập trục / góc chỉ còn cho model cũ
          ...(model?.parts.length ? [] : ACTION_TEMPLATES).map((t) => ({
            id: t.id,
            label: t.label,
            icon: t.icon,
            run: () => leave(() => setTemplate(t)),
          })),
          {
            id: 'empty',
            label: selected ? `Trống, cho ${selected.name}` : 'Trống (chọn bộ phận trước)',
            icon: Plus,
            disabled: !selected,
            run: () => selected && editAction(null, selected.id),
          },
        ],
      },
    },
    {
      id: 'view',
      short: 'Góc nhìn',
      label: 'Lấy góc nhìn cho bước',
      icon: Camera,
      keys: 'C',
      disabled: !editing,
      run: takeView,
    },
    {
      id: 'play',
      short: 'Chạy thử',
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
      disabled: !model,
      run: () => viewer.current?.focus([]),
    },
    {
      id: 'focus',
      label: 'Phóng tới phần đang chọn',
      icon: Crosshair,
      keys: 'F',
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
            pressed: showAssigned,
            run: () => setShowAssigned((v) => !v),
          },
          {
            id: 'hide',
            label: 'Ẩn mảnh đã gán',
            icon: hideAssigned ? EyeOff : Eye,
            pressed: hideAssigned,
            run: () => setHideAssigned((v) => !v),
          },
          {
            id: 'thumbnail',
            label: 'Đặt góc đang xem làm ảnh đại diện',
            icon: ImagePlus,
            disabled: !model || thumbnail.isPending,
            run: () => model && void takeThumbnail(model, false),
          },
        ]),
  ];
  const history = action.draft ? action : parts;
  const undoTools: Tool[] = [
    {
      id: 'undo',
      label: 'Hoàn tác',
      icon: Undo2,
      keys: 'Ctrl+Z',
      disabled: !history.canUndo,
      run: history.undo,
    },
    {
      id: 'redo',
      label: 'Làm lại',
      icon: Redo2,
      keys: 'Ctrl+Y',
      disabled: !history.canRedo,
      run: history.redo,
    },
  ];
  const groups =
    mode === 'parts'
      ? [partTools, undoTools, viewTools]
      : clipModel
        ? [actionTools.filter((t) => t.id === 'play'), viewTools]
        : [motionTools, undoTools, actionTools, viewTools];
  useShortcuts(modes, ...groups, [
    {
      keys: 'Escape',
      run: () => {
        setTool(null);
        setTemplate(null);
        action.setPick(null);
        startPicking(false);
      },
    },
    { keys: 'Ctrl+S', run: () => form.current?.requestSubmit() },
  ]);

  return (
    <div className="flex flex-col gap-2 lg:-mb-5 lg:h-[calc(100dvh-6.25rem)] lg:min-h-[34rem]">
      <EditorHeader
        vehicle={vehicle}
        tabs={tabs}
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
                short: model ? `Model bản ${model.version}` : 'Tải model',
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
              label={mode === 'actions' ? 'Hoạt động' : 'Bộ phận'}
              count={mode === 'actions' ? ordered.length : components.length}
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
          {leftTab === 'tree' && mode === 'actions' ? (
            // Hoàng 19/12: chế độ Hoạt động chỉ liệt kê hoạt động theo bộ phận, không lẫn con mắt / số mảnh / kéo thả
            <ActionOutline
              components={components}
              actions={ordered}
              openActionId={editing?.id ?? null}
              selectedId={selectedId}
              canAdd={!clipModel}
              onOpenAction={(a) => {
                if (clipModel) {
                  setSelectedId(a.componentId);
                  clock.play(a.steps);
                } else if (a.id !== editing?.id) editAction(a, a.componentId);
              }}
              onSelect={select}
            />
          ) : leftTab === 'tree' ? (
            <ComponentTree
              components={components}
              selectedId={selectedId}
              issues={partIssues}
              actions={null}
              openActionId={editing?.id ?? null}
              onOpenAction={(a) => {
                if (clipModel) {
                  setSelectedId(a.componentId);
                  clock.play(a.steps);
                } else if (a.id !== editing?.id) editAction(a, a.componentId);
              }}
              naming={naming}
              onNamed={(name) => {
                const parentId = naming?.parentId ?? null;
                setNaming(null);
                if (name) void createPart(name, parentId, null);
              }}
              onAddInside={addPart}
              onSelect={select}
              onMove={moveParts}
              onToggleShown={(c, show) => void toggleShown(c, show)}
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
          highlighted={picking || action.pick !== null || tool !== null || template !== null}
          captionOnly={Boolean(editing)}
          toneOf={toneOf}
          anchor={anchorTarget}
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
          onDrag={(params) => action.editMotion({ params }, 'params')}
          // Bản model chưa có ảnh đại diện thì chụp góc mở đầu, người soạn không phải nhớ làm
          onReady={() => {
            if (model && !model.hasThumbnail) void takeThumbnail(model, true);
          }}
        >
          {tool || template ? (
            <Notice>
              <span>{tool ? actionTool(tool.code, tool.name).prompt : template?.prompt}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setTool(null);
                  setTemplate(null);
                }}
              >
                Huỷ
              </Button>
            </Notice>
          ) : action.pick ? (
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
          ) : editing && !playing && dragHint ? (
            <Notice>
              <span className="pr-2">{dragHint}</span>
            </Notice>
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
              key={action.session}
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
              handle={panel}
              vehicle={vehicle}
              component={selected}
              picking={picking}
              piecesFromModel={piecesFromModel}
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
                clipModel={clipModel}
                onPlay={(a) => clock.play(a.steps)}
                onEdit={(a) => editAction(a, a.componentId)}
                onCreate={() => setTemplatesOpen(true)}
              />
            </div>
          )}
        </section>
      </div>

      {editing && model ? (
        <div className="shrink-0 lg:h-(--bottom)" style={{ '--bottom': `${bottom.size}px` } as CSSProperties}>
          <ResizeHandle panel={bottom} side="bottom" label="Chiều cao dòng thời gian" />
          <div className="h-44 lg:h-[calc(100%-0.5rem)]">
            <Timeline
              key={action.session}
              editor={action}
              clock={clock}
              types={actionTypes.data ?? []}
              model={model}
              saving={saving}
              onPlay={play}
              onSave={() => form.current?.requestSubmit()}
              onClose={() => leave(() => undefined)}
            />
          </div>
        </div>
      ) : null}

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
