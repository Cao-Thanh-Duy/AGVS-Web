import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useThree, type RootState, type ThreeEvent } from '@react-three/fiber';
import { useQuery } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { useEffect, useImperativeHandle, useMemo, useRef, useSyncExternalStore, type Ref } from 'react';
import { Box3, Color, Vector3, type Material, type Mesh, type Object3D, type PerspectiveCamera } from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { StateBox } from '@/shared/components/StateBox';
import { MEDIA } from '@/shared/constants/media';

import { downloadModel } from '../api/authoringApi';
import type { ActionStep, StepMotion, Vector } from '../types';
import type { PlaybackClock } from '../utils/actionTimeline';
import { ModelAnimator, roundVector } from '../utils/modelAnimator';

import { AnchorMarker, type AnchorTarget } from './AnchorMarker';
import { ModelPlayback, MotionGuides, type Orbit } from './ModelPlayback';
import { MotionGizmo, type MotionParams } from './MotionGizmo';

/** Mảnh bị ẩn chuyển sang lớp này: `visible = false` sẽ ẩn cả mảnh con, còn lớp thì chỉ ẩn đúng mảnh đó (cả khi vẽ lẫn khi bấm). */
const HIDDEN_LAYER = 5;
/** Kéo xoay quá ngưỡng này (điểm ảnh) thì không tính là bấm chọn. */
const CLICK_SLOP = 5;
const THUMBNAIL = { width: 640, height: 400 };
const UP = new Vector3(0, 1, 0);

interface LoadedModel {
  scene: Object3D;
  /** Tên mảnh gốc trong GLB của mỗi lưới. */
  pieceOf: Map<Object3D, string>;
  /** Tên gốc trong GLB của mọi node có tên (không chỉ lưới). */
  nameOf: Map<Object3D, string>;
  materials: Map<Mesh, Material | Material[]>;
  animator: ModelAnimator;
}

/**
 * Đọc GLB bằng GLTFLoader. Không dùng `object.name` làm tên mảnh: three.js bỏ các ký tự như dấu chấm trong tên, còn Backend và bản mô phỏng
 * giữ tên gốc — tra ngược về chỉ số node trong file.
 */
async function loadModel(path: string): Promise<LoadedModel> {
  const draco = new DRACOLoader().setDecoderPath(MEDIA.dracoDecoder);
  try {
    const gltf = await new GLTFLoader().setDRACOLoader(draco).parseAsync(await downloadModel(path), '');
    const names = (gltf.parser.json as { nodes?: { name?: string }[] }).nodes ?? [];
    const pieceOf = new Map<Object3D, string>();
    const objectOf = new Map<string, Object3D>();
    const nameOf = new Map<Object3D, string>();
    const materials = new Map<Mesh, Material | Material[]>();
    const walk = (object: Object3D, piece: string | undefined) => {
      const index = gltf.parser.associations.get(object)?.nodes;
      const own = index === undefined ? undefined : names[index]?.name;
      const name = own ?? piece;
      if (own && !objectOf.has(own)) objectOf.set(own, object);
      if (own) nameOf.set(object, own);
      if ((object as Mesh).isMesh) {
        if (name) pieceOf.set(object, name);
        materials.set(object as Mesh, (object as Mesh).material);
      }
      for (const child of object.children) walk(child, name);
    };
    walk(gltf.scene, undefined);
    const animator = new ModelAnimator(gltf.scene, objectOf, gltf.animations, materials);
    return { scene: gltf.scene, pieceOf, nameOf, materials, animator };
  } finally {
    draco.dispose();
  }
}

export type PieceTone = 'selected' | 'assigned' | 'hidden' | 'plain';

export interface ModelViewerHandle {
  /** Đưa camera tới các mảnh; rỗng = cả phương tiện. */
  focus: (pieces: readonly string[]) => void;
  /** Ảnh cả phương tiện theo hướng đang xem, không tô màu. null khi chưa dựng xong. */
  capture: () => Promise<Blob | null>;
  /** Góc đang xem, để lưu vào một bước. */
  view: () => NonNullable<ActionStep['camera']> | null;
  look: (view: NonNullable<ActionStep['camera']>) => void;
  /** Hộp bao các mảnh ở tư thế gốc (mét, hệ của xe); null khi không mảnh nào có hình. */
  bounds: (pieces: readonly string[]) => { min: Vector; max: Vector } | null;
}

interface ModelViewerProps {
  /** Đường dẫn file của một bản model (không đổi nội dung nên giữ được trong bộ nhớ). */
  path: string;
  toneOf: (piece: string) => PieceTone;
  /** `at`: chỗ bấm, điểm ảnh trong khung. */
  onPick: (piece: string | null, at?: { x: number; y: number }) => void;
  /** Có thì lần bấm kế tiếp lấy điểm trên mặt model thay cho chọn mảnh. */
  onPoint?: ((point: Vector) => void) | null;
  /** Đồng hồ chạy thử hoạt động. */
  clock: PlaybackClock;
  /** Chuyển động đang soạn: vẽ trục, tâm và hướng khi không chạy thử. */
  guide?: StepMotion | null;
  /** Kéo tay cầm của chuyển động đang soạn (Trượt, Xoay). */
  onDrag?: (params: MotionParams) => void;
  /** Model đã dựng xong, camera ở góc mặc định. */
  onReady?: () => void;
  /** Chấm của bộ phận ở màn Tìm hiểu (contract.63): hiện và kéo được khi không chạy thử, không soạn chuyển động. */
  anchor?: AnchorTarget | null;
  ref?: Ref<ModelViewerHandle>;
}

/** Màu tô lấy từ token của trang nên theo đúng giao diện sáng / tối. */
function tokenColor(name: string): Color {
  return new Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
}

/** Thay hẳn màu sơn và ảnh: chỉ pha thêm thì cửa đỏ tô xanh ra màu nâu, không nhận ra. Đổ bóng vẫn giữ nên còn thấy hình khối. */
function tinted(material: Material, color: Color): Material {
  const copy = material.clone();
  const paint = copy as Material & {
    color?: Color;
    map?: unknown;
    emissive?: Color;
    emissiveMap?: unknown;
    metalness?: number;
  };
  paint.color?.copy(color);
  paint.map = null;
  if (paint.metalness !== undefined) paint.metalness = 0;
  if (paint.emissive) {
    paint.emissive.copy(color).multiplyScalar(0.25);
    paint.emissiveMap = null;
  }
  return copy;
}

/** Tô / ẩn từng mảnh; trả hàm đưa vật liệu gốc về. Đối tượng three.js sửa tại chỗ nên để ngoài component. */
function paintModel(model: LoadedModel, toneOf: (piece: string) => PieceTone): () => void {
  const colors = { selected: tokenColor('--c-accent'), assigned: tokenColor('--p-c3') };
  const cache = new Map<string, Material>();
  const paint = (material: Material, tone: 'selected' | 'assigned') => {
    const key = `${material.uuid}:${tone}`;
    const copy = cache.get(key) ?? tinted(material, colors[tone]);
    cache.set(key, copy);
    return copy;
  };
  for (const [mesh, original] of model.materials) {
    const piece = model.pieceOf.get(mesh);
    const tone = piece ? toneOf(piece) : 'plain';
    mesh.layers.set(tone === 'hidden' ? HIDDEN_LAYER : 0);
    if (tone !== 'selected' && tone !== 'assigned') mesh.material = original;
    else
      mesh.material = Array.isArray(original) ? original.map((m) => paint(m, tone)) : paint(original, tone);
  }
  return () => {
    for (const [mesh, original] of model.materials) mesh.material = original;
    for (const copy of cache.values()) copy.dispose();
  };
}

/** Khoảng cách từ tâm hộp để cả 8 góc nằm trong khung khi nhìn từ hướng `from` (vector đơn vị), chừa lề 8 %. */
function fitDistance(box: Box3, center: Vector3, from: Vector3, fov: number, aspect: number): number {
  const right = new Vector3().crossVectors(UP, from).normalize();
  const up = new Vector3().crossVectors(from, right);
  const tan = Math.tan((fov * Math.PI) / 360);
  let distance = 0;
  for (let i = 0; i < 8; i++) {
    const corner = new Vector3(
      i & 1 ? box.max.x : box.min.x,
      i & 2 ? box.max.y : box.min.y,
      i & 4 ? box.max.z : box.min.z,
    ).sub(center);
    const half = Math.max(Math.abs(corner.dot(right)) / aspect, Math.abs(corner.dot(up)));
    distance = Math.max(distance, (half / tan) * 1.08 + corner.dot(from));
  }
  return distance;
}

/** Hướng từ điểm nhìn ra camera; nhìn thẳng từ trên xuống thì nghiêng một chút để còn xác định được chiều ngang. */
function viewDirection(camera: PerspectiveCamera, target: Vector3): Vector3 {
  const from = camera.position.clone().sub(target).normalize();
  return Math.abs(from.y) > 0.999 ? from.setZ(from.z + 0.05).normalize() : from;
}

/** Đặt camera nhìn `target`; `direction` bỏ trống = giữ hướng đang nhìn, `room` > 1 = lùi ra để còn thấy xung quanh. */
function frameBox(state: RootState, whole: Box3, target: Box3, direction?: Vector3, room = 1) {
  const camera = state.camera as PerspectiveCamera;
  const controls = state.controls as unknown as Orbit | null;
  if (!controls || target.isEmpty()) return;
  const center = target.getCenter(new Vector3());
  const from = direction?.clone().normalize() ?? viewDirection(camera, controls.target);
  // Theo cỡ cả phương tiện, không theo mảnh: phóng vào bu lông vẫn thấy phần còn lại
  const size = Math.max(whole.getSize(new Vector3()).length(), 0.1);
  const distance = Math.max(fitDistance(target, center, from, camera.fov, camera.aspect) * room, size / 20);
  camera.position.copy(center).addScaledVector(from, distance);
  camera.near = size / 500;
  camera.far = size * 20;
  camera.updateProjectionMatrix();
  controls.target.copy(center);
  controls.update();
  state.invalidate();
}

/** Góc mở đầu: chéo trước bên phải, hơi từ trên xuống. */
const frameHome = (state: RootState, whole: Box3) => frameBox(state, whole, whole, new Vector3(1, 0.55, 1.1));

/** Ảnh cả phương tiện theo hướng đang nhìn, không tô màu, tự co vừa khung ảnh. Vẽ bằng camera riêng để khung đang xem không nhảy. */
function captureModel(state: RootState, model: LoadedModel, whole: Box3): Promise<Blob | null> {
  const { gl, scene, controls, size, viewport, invalidate } = state;
  const camera = (state.camera as PerspectiveCamera).clone();
  const center = whole.getCenter(new Vector3());
  const from = viewDirection(camera, (controls as unknown as Orbit | null)?.target ?? center);
  camera.aspect = THUMBNAIL.width / THUMBNAIL.height;
  camera.position
    .copy(center)
    .addScaledVector(from, fitDistance(whole, center, from, camera.fov, camera.aspect));
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  const painted = [...model.materials.keys()].map((mesh) => [mesh, mesh.material, mesh.layers.mask] as const);
  for (const [mesh, original] of model.materials) {
    mesh.material = original;
    mesh.layers.set(0);
  }
  gl.setPixelRatio(1);
  gl.setSize(THUMBNAIL.width, THUMBNAIL.height, false);
  gl.render(scene, camera);
  // Chép ngay sau khi vẽ: bộ đệm WebGL bị xoá khi trình duyệt sang khung hình kế tiếp
  const out = document.createElement('canvas');
  out.width = THUMBNAIL.width;
  out.height = THUMBNAIL.height;
  out.getContext('2d')?.drawImage(gl.domElement, 0, 0);
  for (const [mesh, material, mask] of painted) {
    mesh.material = material;
    mesh.layers.mask = mask;
  }
  gl.setPixelRatio(viewport.dpr);
  gl.setSize(size.width, size.height, false);
  invalidate();
  return new Promise((resolve) => out.toBlob(resolve, 'image/png'));
}

function lookFrom(state: RootState, view: NonNullable<ActionStep['camera']>) {
  const controls = state.controls as unknown as Orbit | null;
  if (!controls) return;
  state.camera.position.fromArray(view.position);
  controls.target.fromArray(view.target);
  controls.update();
  state.invalidate();
}

interface SceneProps extends Omit<ModelViewerProps, 'path' | 'ref'> {
  model: LoadedModel;
  handle?: Ref<ModelViewerHandle>;
}

function Scene({
  model,
  toneOf,
  onPick,
  onPoint,
  clock,
  guide,
  onDrag,
  onReady,
  anchor,
  handle,
}: SceneProps) {
  const get = useThree((s) => s.get);
  const controls = useThree((s) => s.controls);
  const whole = useMemo(() => new Box3().setFromObject(model.scene), [model]);
  const size = useMemo(() => whole.getSize(new Vector3()).length(), [whole]);
  const ready = useRef(false);
  const previewing = useSyncExternalStore(clock.subscribe, () => clock.get().total > 0);
  // Mũi tên khác màu cả hai màu tô, không thì vẽ trên mảnh đang tô là lẫn mất
  const colors = useMemo(
    () => ({
      primary: tokenColor('--c-accent'),
      secondary: tokenColor('--p-c1'),
      guide: tokenColor('--p-c3'),
    }),
    [],
  );

  useEffect(() => {
    if (!controls || ready.current) return;
    ready.current = true;
    frameHome(get(), whole);
    onReady?.();
  }, [controls, get, whole, onReady]);

  useEffect(() => {
    if (previewing) return; // lúc chạy thử thì ModelPlayback giữ vật liệu
    const restore = paintModel(model, toneOf);
    get().invalidate();
    return restore;
  }, [model, toneOf, get, previewing]);

  // Kéo được thì hiện mảnh ở đích; đang bấm chọn tâm xoay thì trả về chỗ gốc, điểm bấm mới đúng hệ của xe
  const draggable =
    !previewing &&
    !onPoint &&
    Boolean(guide?.nodes?.length) &&
    (guide?.typeCode === 'TRANSLATE' || guide?.typeCode === 'ROTATE');
  // Trạng thái: kéo thanh % thì bộ phận đứng ngay ở mức đó
  const stateShown = !previewing && guide?.typeCode === 'STATE' && typeof guide.params?.clip === 'string';
  const poseKey = draggable || stateShown ? JSON.stringify(guide) : null;
  useEffect(() => {
    if (poseKey === null) return;
    model.animator.pose(JSON.parse(poseKey) as StepMotion);
    get().invalidate();
    return () => {
      model.animator.pose(null);
      get().invalidate();
    };
  }, [model, poseKey, get]);
  const onHandle = useRef(false);

  useImperativeHandle(
    handle,
    () => ({
      focus(pieces) {
        if (pieces.length === 0) return frameHome(get(), whole);
        const wanted = new Set(pieces);
        const target = new Box3();
        for (const [object, piece] of model.pieceOf) if (wanted.has(piece)) target.expandByObject(object);
        frameBox(get(), whole, target, undefined, 1.8);
      },
      capture: () => captureModel(get(), model, whole),
      view() {
        const { camera, controls: orbit } = get();
        const target = (orbit as unknown as Orbit | null)?.target;
        return target ? { position: roundVector(camera.position), target: roundVector(target) } : null;
      },
      look: (view) => lookFrom(get(), view),
      bounds(pieces) {
        const box = model.animator.boxOf(pieces);
        return box.isEmpty() ? null : { min: roundVector(box.min), max: roundVector(box.max) };
      },
    }),
    [get, model, whole],
  );

  return (
    <>
      <primitive
        object={model.scene}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (e.delta > CLICK_SLOP || onHandle.current) return;
          if (onPoint) onPoint(roundVector(e.point));
          else
            onPick(model.pieceOf.get(e.object) ?? null, {
              x: e.nativeEvent.offsetX,
              y: e.nativeEvent.offsetY,
            });
        }}
      />
      {previewing ? (
        <ModelPlayback animator={model.animator} clock={clock} colors={colors} size={size} />
      ) : guide ? (
        <>
          <MotionGuides animator={model.animator} motions={[guide]} color={colors.guide} size={size} />
          {draggable && onDrag ? (
            <MotionGizmo
              // Mảnh, kiểu khác là tay cầm khác
              key={`${guide.typeCode}:${(guide.nodes ?? []).join()}`}
              animator={model.animator}
              motion={guide}
              busy={onHandle}
              color={colors.guide}
              size={size}
              onChange={onDrag}
            />
          ) : null}
        </>
      ) : anchor && !onPoint ? (
        <AnchorMarker scene={model.scene} nameOf={model.nameOf} target={anchor} />
      ) : null}
    </>
  );
}

/** Khung 3D của màn soạn phương tiện: kéo xoay, cuộn phóng, bấm chọn mảnh. Tải lười (three.js nặng). */
export function ModelViewer({ path, ref, ...props }: ModelViewerProps) {
  const model = useQuery({
    queryKey: ['vehicle-files', 'gltf', path],
    queryFn: () => loadModel(path),
    staleTime: Infinity,
    structuralSharing: false, // đối tượng three.js, không so từng trường
    retry: 1,
  });

  if (model.isPending)
    return (
      <div className="grid size-full place-items-center" role="status">
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-5 animate-spin" aria-hidden /> Đang tải model 3D…
        </span>
      </div>
    );
  if (model.isError)
    return <StateBox tone="error">Không mở được model 3D. Kiểm tra mạng rồi tải lại trang.</StateBox>;

  return (
    <Canvas
      dpr={[1, 2]}
      frameloop="demand"
      camera={{ position: [4, 2, 4], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onPointerMissed={(e) => e.type === 'click' && props.onPick(null)}
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 8, 4]} intensity={1.6} />
      <directionalLight position={[-6, 3, -4]} intensity={0.7} />
      {/* Môi trường phản chiếu dựng bằng tấm sáng, không tải HDR từ mạng (như VehicleModelStage) */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3}
          position={[0, 6, 0]}
          rotation-x={Math.PI / 2}
          scale={[12, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          position={[6, 2, 3]}
          rotation-y={-Math.PI / 2.4}
          scale={[8, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          position={[-6, 2, -2]}
          rotation-y={Math.PI / 2.4}
          scale={[8, 3, 1]}
        />
      </Environment>
      <OrbitControls makeDefault enableDamping={false} />
      <Scene key={path} model={model.data} handle={ref} {...props} />
    </Canvas>
  );
}
