import {
  AdditiveBlending,
  Box3,
  CanvasTexture,
  Color,
  Matrix4,
  PropertyBinding,
  Quaternion,
  Sprite,
  SpriteMaterial,
  Vector3,
  type AnimationClip,
  type Material,
  type Mesh,
  type Object3D,
} from 'three';

import type { ActionStep, StepMotion, Vector } from '../types';

import {
  actionDuration,
  eased,
  lampOn,
  RESTORE_SEC,
  shownDuring,
  stepAt,
  stepStarts,
} from './actionTimeline';

type Materials = Map<Mesh, Material | Material[]>;

interface Rest {
  position: Vector3;
  quaternion: Quaternion;
  scale: Vector3;
  /** Đổi hệ của cha (tư thế gốc) sang hệ của xe, và ngược lại. */
  parentWorld: Matrix4;
  parentInverse: Matrix4;
  worldInverse: Matrix4;
}

/** Phần một mảnh lệch khỏi tư thế gốc, trong hệ của xe. Chuyển động sau ghi đè chuyển động trước cùng loại. */
interface Offset {
  axis: Vector3;
  pivot: Vector3;
  degrees: number;
  shift: Vector3;
  shake: Vector3;
}

interface ClipPose {
  clip: AnimationClip;
  seconds: number;
}

/** Nội suy của một đường animation; kiểu của three.js không khai báo hàm này. */
interface Track {
  name: string;
  getValueSize: () => number;
  createInterpolant: (result: Float32Array) => { evaluate: (t: number) => ArrayLike<number> };
}

const toVector = (v: unknown): Vector3 | null =>
  Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === 'number' && Number.isFinite(x))
    ? new Vector3(...(v as [number, number, number]))
    : null;
const toNumber = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

const direction = (m: StepMotion) => {
  const axis = toVector(m.params?.axis);
  return axis && axis.lengthSq() > 1e-8 ? axis.normalize() : null;
};

/** Bán kính lớn nhất của hộp quanh một trục đi qua `pivot`. */
function reach(box: Box3, pivot: Vector3, axis: Vector3): number {
  let radius = 0;
  for (let i = 0; i < 8; i++) {
    const corner = new Vector3(
      i & 1 ? box.max.x : box.min.x,
      i & 2 ? box.max.y : box.min.y,
      i & 4 ? box.max.z : box.min.z,
    ).sub(pivot);
    radius = Math.max(radius, corner.projectOnPlane(axis).length());
  }
  return radius;
}

export interface Guide {
  kind: 'arc' | 'line';
  /** Điểm dọc đường đi, đầu mũi tên ở điểm cuối. */
  points: Vector3[];
  /** Hai đầu trục xoay. */
  axis?: [Vector3, Vector3];
}

/**
 * Đặt tư thế model theo thời gian của hoạt động. Tính lại từ tư thế gốc mỗi lần nên tua tới tua lui được.
 *
 * Quy ước dùng chung với bản mô phỏng: góc, khoảng cách so với tư thế gốc; trục và tâm theo hệ của xe (file GLB) ở tư thế gốc; một mảnh vừa
 * xoay vừa trượt thì trượt theo hướng đã xoay; không đặt tâm thì lấy tâm hộp bao của mảnh (gồm mảnh con).
 */
export class ModelAnimator {
  private readonly rest = new Map<Object3D, Rest>();
  private readonly meshBoxes = new Map<Object3D, Box3>();
  private readonly painted = new Map<string, Material>();
  /** Quầng sáng của đèn đang bật: chỉ đổi màu phát sáng thì đèn trắng trên thân trắng không thấy khác. */
  private readonly halos = new Map<Mesh, Sprite>();
  private readonly clipTargets = new Map<AnimationClip, Object3D[]>();
  private moved = new Set<Object3D>();
  private readonly scene: Object3D;
  private readonly pieces: ReadonlyMap<string, Object3D>;
  private readonly clips: readonly AnimationClip[];
  private readonly materials: Materials;

  constructor(
    scene: Object3D,
    pieces: ReadonlyMap<string, Object3D>,
    clips: readonly AnimationClip[],
    materials: Materials,
  ) {
    this.scene = scene;
    this.pieces = pieces;
    this.clips = clips;
    this.materials = materials;
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      const parentWorld = o === scene || !o.parent ? new Matrix4() : o.parent.matrixWorld.clone();
      this.rest.set(o, {
        position: o.position.clone(),
        quaternion: o.quaternion.clone(),
        scale: o.scale.clone(),
        parentWorld,
        parentInverse: parentWorld.clone().invert(),
        worldInverse: o.matrixWorld.clone().invert(),
      });
      const geometry = (o as Mesh).isMesh ? (o as Mesh).geometry : null;
      if (!geometry) return;
      geometry.computeBoundingBox();
      if (geometry.boundingBox)
        this.meshBoxes.set(o, geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
  }

  /** Hộp bao các mảnh ở tư thế gốc. */
  boxOf(pieces: readonly string[]): Box3 {
    const box = new Box3();
    for (const piece of pieces)
      this.pieces.get(piece)?.traverse((o) => {
        const mesh = this.meshBoxes.get(o);
        if (mesh) box.union(mesh);
      });
    return box;
  }

  private centerOf(piece: string): Vector3 | null {
    const box = this.boxOf([piece]);
    return box.isEmpty() ? null : box.getCenter(new Vector3());
  }

  private pivotOf(m: StepMotion, piece: string) {
    return toVector(m.params?.pivot) ?? this.centerOf(piece) ?? new Vector3();
  }

  /** Vị trí nhãn lúc này: mép trên của mảnh cộng phần dời, đi theo mảnh đang chuyển động. */
  anchor(m: StepMotion): Vector3 | null {
    const piece = m.nodes?.[0];
    const object = piece && this.pieces.get(piece);
    if (!object) return null;
    const box = this.boxOf([piece]);
    if (box.isEmpty()) return null;
    const at = box.getCenter(new Vector3()).setY(box.max.y);
    const rest = this.rest.get(object);
    if (rest) at.applyMatrix4(rest.worldInverse).applyMatrix4(object.matrixWorld);
    return at.add(toVector(m.params?.offset) ?? new Vector3());
  }

  /** Mũi tên chỉ hướng của từng mảnh; null khi kiểu này không có hướng hoặc còn thiếu số. */
  guides(m: StepMotion): Guide[] {
    const axis = direction(m);
    if (!axis) return [];
    return (m.nodes ?? []).flatMap((piece): Guide[] => {
      const box = this.boxOf([piece]);
      if (box.isEmpty()) return [];
      const center = box.getCenter(new Vector3());
      if (m.typeCode === 'TRANSLATE') {
        const from = toNumber(m.params?.fromM);
        const to = toNumber(m.params?.toM);
        if (from === to) return [];
        return [
          {
            kind: 'line',
            points: [from, to].map((d) => center.clone().addScaledVector(axis, d)),
          },
        ];
      }
      const pivot = this.pivotOf(m, piece);
      const radius = Math.max(reach(box, pivot, axis) * 0.8, 0.02);
      const half = axis.clone().multiplyScalar(radius * 0.6);
      const spin = m.typeCode === 'SPIN';
      const from = spin ? 0 : toNumber(m.params?.fromDeg);
      const sweep = spin
        ? Math.sign(toNumber(m.params?.degPerSec)) * 270
        : Math.min(Math.max(toNumber(m.params?.toDeg) - from, -330), 330);
      const start = center.clone().sub(pivot).projectOnPlane(axis);
      // Tâm trùng tâm mảnh (bánh xe): không có hướng nào nổi bật, lấy phía trên, trục đứng thì lấy phía trước
      if (start.length() < radius * 0.05)
        start.set(0, Math.abs(axis.y) > 0.9 ? 0 : 1, Math.abs(axis.y) > 0.9 ? 1 : 0).projectOnPlane(axis);
      start.setLength(radius);
      return [
        {
          kind: 'arc',
          axis: [pivot.clone().sub(half), pivot.clone().add(half)],
          points:
            sweep === 0
              ? []
              : Array.from({ length: 33 }, (_, i) =>
                  start
                    .clone()
                    .applyAxisAngle(axis, ((from + (sweep * i) / 32) * Math.PI) / 180)
                    .add(pivot),
                ),
        },
      ];
    });
  }

  private clipOf(m: StepMotion) {
    return this.clips.find((c) => c.name === m.params?.clip) ?? null;
  }

  /** Mảnh mà clip làm chuyển động: STATE không có danh sách mảnh, tô sáng theo đây. */
  private targetsOf(clip: AnimationClip): Object3D[] {
    let found = this.clipTargets.get(clip);
    if (!found) {
      found = [
        ...new Set(
          (clip.tracks as unknown as Track[]).flatMap((t) => {
            const node = PropertyBinding.findNode(
              this.scene,
              PropertyBinding.parseTrackName(t.name).nodeName,
            ) as Object3D | null;
            return node ? [node] : [];
          }),
        ),
      ];
      this.clipTargets.set(clip, found);
    }
    return found;
  }

  /** Đặt mảnh ở đích của một chuyển động để thấy ngay lúc đang kéo; null = về tư thế gốc. Không đụng màu. */
  pose(m: StepMotion | null) {
    const clip = m?.typeCode === 'STATE' ? this.clipOf(m) : null;
    if (m && clip)
      return this.place(
        new Map(),
        [{ clip, seconds: stateSeconds(toNumber(m.params?.target, 100), clip) }],
        1,
      );
    const offsets = new Map<Object3D, Offset>();
    const axis = m && direction(m);
    if (m && axis)
      for (const piece of m.nodes ?? []) {
        const object = this.pieces.get(piece);
        if (!object) continue;
        const slide = m.typeCode === 'TRANSLATE';
        offsets.set(object, {
          axis,
          pivot: this.pivotOf(m, piece),
          degrees: slide ? 0 : toNumber(m.params?.toDeg),
          shift: axis.clone().multiplyScalar(slide ? toNumber(m.params?.toM) : 0),
          shake: new Vector3(),
        });
      }
    this.place(offsets, [], 1);
  }

  /**
   * Giây trên dòng thời gian của hoạt động mà clip có khung khoá (keyframe), để thanh chạy thử đánh dấu. Tính cùng luật với `apply`:
   * STATE đi đều từ mức trước đó tới mức đích, CLIP chạy theo tốc độ.
   */
  keyframes(steps: readonly ActionStep[]): number[] {
    const times = (clip: AnimationClip) => [
      ...new Set(
        (clip.tracks as unknown as { times: ArrayLike<number> }[]).flatMap((t) => Array.from(t.times)),
      ),
    ];
    const levels = new Map<string, number>();
    const starts = stepStarts(steps);
    const marks: number[] = [];
    steps.forEach((step, index) => {
      for (const m of step.motions ?? []) {
        const p = m.params ?? {};
        const begin = (starts[index] ?? 0) + m.delaySec;
        if (m.typeCode === 'STATE') {
          const clip = this.clipOf(m);
          const key = String(p.component ?? p.clip);
          const target = toNumber(p.target, 100);
          const from = levels.get(key) ?? 0;
          levels.set(key, target);
          if (!clip || clip.duration <= 0 || from === target) continue;
          for (const t of times(clip)) {
            const k = ((t / clip.duration) * 100 - from) / (target - from);
            if (k >= -1e-6 && k <= 1 + 1e-6) marks.push(begin + Math.min(Math.max(k, 0), 1) * m.durationSec);
          }
        } else if (m.typeCode === 'CLIP') {
          const clip = this.clips.find((c) => c.name === p.clip);
          const speed = toNumber(p.speed, 1);
          if (!clip || speed <= 0) continue;
          for (const t of times(clip)) {
            const at = (p.reverse === true ? clip.duration - t : t) / speed;
            if (at <= m.durationSec + 1e-6) marks.push(begin + at);
          }
        }
      }
    });
    // Mốc trùng nhau (cùng khung ở nhiều đường, hai bước nối nhau) chỉ vẽ một lần
    return [...new Set(marks.map((t) => Math.round(t * 100) / 100))].sort((a, b) => a - b);
  }

  apply(steps: readonly ActionStep[], time: number, colors: { primary: Color; secondary: Color }) {
    const end = actionDuration(steps);
    /** 1 khi đang chạy, giảm về 0 trong lúc trả mảnh về chỗ cũ. */
    const strength = time < end ? 1 : 1 - eased('SMOOTH', Math.min((time - end) / RESTORE_SEC, 1));
    const offsets = new Map<Object3D, Offset>();
    const poses: ClipPose[] = [];
    const lamps = new Map<Mesh, { on: boolean; color: string | null }>();
    const glow = new Map<Mesh, 'primary' | 'secondary'>();
    const offsetOf = (object: Object3D) => {
      const found = offsets.get(object) ?? {
        axis: new Vector3(0, 1, 0),
        pivot: new Vector3(),
        degrees: 0,
        shift: new Vector3(),
        shake: new Vector3(),
      };
      offsets.set(object, found);
      return found;
    };
    const eachMesh = (m: StepMotion, run: (mesh: Mesh) => void) => {
      const clip = m.typeCode === 'STATE' ? this.clipOf(m) : null;
      const roots = clip
        ? this.targetsOf(clip)
        : (m.nodes ?? []).flatMap((piece) => this.pieces.get(piece) ?? []);
      for (const root of roots) root.traverse((o) => (o as Mesh).isMesh && run(o as Mesh));
    };
    /** Trạng thái mỗi bộ phận sau các bước đã qua: STATE đi từ mức trước đó, không về 0 rồi mới đi. */
    const levels = new Map<string, number>();

    const starts = stepStarts(steps);
    const current = stepAt(steps, time);
    steps.forEach((step, index) => {
      const stepTime = time - (starts[index] ?? 0);
      if (stepTime < 0) return;
      for (const m of step.motions ?? []) {
        const highlights = m.typeCode === 'HIGHLIGHT' || m.typeCode === 'LABEL';
        if (index === current && (!highlights || shownDuring(m, stepTime)) && m.typeCode !== 'SHAKE')
          eachMesh(m, (mesh) => {
            if (glow.get(mesh) !== 'primary')
              glow.set(mesh, m.role === 'SECONDARY' ? 'secondary' : 'primary');
          });
        const elapsed = stepTime - m.delaySec;
        if (elapsed < 0) continue;
        const k = m.durationSec > 0 ? Math.min(elapsed / m.durationSec, 1) : 1;
        const p = m.params ?? {};
        const between = (from: number, to: number) => from + (to - from) * eased(p.ease, k);
        const axis = direction(m);
        const turn = (degrees: number) => {
          for (const piece of m.nodes ?? []) {
            const object = this.pieces.get(piece);
            if (object && axis)
              Object.assign(offsetOf(object), {
                axis,
                pivot: this.pivotOf(m, piece),
                degrees: degrees * strength,
              });
          }
        };
        switch (m.typeCode) {
          case 'ROTATE':
            turn(between(toNumber(p.fromDeg), toNumber(p.toDeg)));
            break;
          case 'SPIN':
            turn(toNumber(p.degPerSec) * Math.min(elapsed, m.durationSec));
            break;
          case 'TRANSLATE':
            for (const piece of m.nodes ?? []) {
              const object = this.pieces.get(piece);
              if (object && axis)
                offsetOf(object)
                  .shift.copy(axis)
                  .multiplyScalar(between(toNumber(p.fromM), toNumber(p.toM)) * strength);
            }
            break;
          case 'SHAKE': {
            if (k >= 1 || strength < 1) break;
            const phase = elapsed * toNumber(p.frequencyHz, 12) * Math.PI * 2;
            const size = toNumber(p.amplitudeM) * Math.sin(Math.PI * k);
            const targets = m.nodes?.length
              ? m.nodes.flatMap((piece) => this.pieces.get(piece) ?? [])
              : [this.scene];
            for (const object of targets)
              offsetOf(object)
                .shake.set(Math.sin(phase * 0.91), Math.sin(phase), Math.sin(phase * 1.13))
                .multiplyScalar(size);
            break;
          }
          case 'CLIP': {
            const clip = this.clips.find((c) => c.name === p.clip);
            if (!clip) break;
            const played = Math.min(elapsed * toNumber(p.speed, 1), clip.duration);
            poses.push({ clip, seconds: p.reverse === true ? clip.duration - played : played });
            break;
          }
          case 'STATE': {
            const clip = this.clipOf(m);
            const key = String(p.component ?? p.clip);
            const target = toNumber(p.target, 100);
            // Đi đều theo thời gian: độ êm đã làm sẵn trong clip, làm mềm thêm ở đây thì Web lệch Unity
            const from = levels.get(key) ?? 0;
            const level = from + (target - from) * k;
            levels.set(key, target);
            if (clip) poses.push({ clip, seconds: stateSeconds(level, clip) });
            break;
          }
          case 'LIGHT':
            if (strength < 1) break;
            eachMesh(m, (mesh) =>
              lamps.set(mesh, {
                on: lampOn(p.mode, elapsed, m.durationSec, toNumber(p.blinkHz, 1.5)),
                color: typeof p.color === 'string' ? p.color : null,
              }),
            );
        }
      }
    });

    this.place(offsets, poses, strength);
    this.paint(lamps, glow, colors);
  }

  private place(offsets: Map<Object3D, Offset>, poses: ClipPose[], strength: number) {
    for (const object of this.moved) this.toRest(object);
    this.moved = new Set(offsets.keys());
    for (const pose of poses)
      for (const track of pose.clip.tracks as unknown as Track[]) {
        const { nodeName, propertyName } = PropertyBinding.parseTrackName(track.name);
        const object = PropertyBinding.findNode(this.scene, nodeName) as Object3D | null;
        const rest = object && this.rest.get(object);
        if (!rest) continue;
        const value = Array.from(
          track.createInterpolant(new Float32Array(track.getValueSize())).evaluate(pose.seconds),
        );
        this.moved.add(object);
        if (propertyName === 'quaternion')
          object.quaternion.copy(rest.quaternion).slerp(new Quaternion().fromArray(value), strength);
        else if (propertyName === 'position' || propertyName === 'scale')
          object[propertyName].copy(rest[propertyName]).lerp(new Vector3().fromArray(value), strength);
      }
    for (const object of this.moved) {
      object.updateMatrix();
      const offset = offsets.get(object);
      const rest = this.rest.get(object);
      if (!offset || !rest) continue;
      // Lệch trong hệ của xe, đặt giữa hai phép đổi hệ của cha: mảnh cha chuyển động thì mảnh con đi theo
      const delta = new Matrix4()
        .makeTranslation(offset.shake)
        .multiply(new Matrix4().makeTranslation(offset.pivot))
        .multiply(new Matrix4().makeRotationAxis(offset.axis, (offset.degrees * Math.PI) / 180))
        .multiply(new Matrix4().makeTranslation(offset.shift.clone().sub(offset.pivot)));
      object.matrixAutoUpdate = false;
      object.matrix.premultiply(rest.parentWorld).premultiply(delta).premultiply(rest.parentInverse);
      object.matrixWorldNeedsUpdate = true;
    }
    this.scene.updateMatrixWorld();
  }

  private toRest(object: Object3D) {
    const rest = this.rest.get(object);
    if (!rest) return;
    object.matrixAutoUpdate = true;
    object.position.copy(rest.position);
    object.quaternion.copy(rest.quaternion);
    object.scale.copy(rest.scale);
    object.updateMatrix();
    object.matrixWorldNeedsUpdate = true;
  }

  private paint(
    lamps: Map<Mesh, { on: boolean; color: string | null }>,
    glow: Map<Mesh, 'primary' | 'secondary'>,
    colors: { primary: Color; secondary: Color },
  ) {
    for (const [mesh, original] of this.materials) {
      const lamp = lamps.get(mesh);
      const role = glow.get(mesh);
      if (!lamp && !role) {
        mesh.material = original;
        continue;
      }
      const key = lamp ? `lamp:${lamp.on}:${lamp.color}` : `${role}:${role && colors[role].getHexString()}`;
      const shade = (material: Material) => {
        const id = `${material.uuid}:${key}`;
        const copy =
          this.painted.get(id) ??
          glowing(material, lamp ? (lamp.on ? (lamp.color ?? 'own') : 'off') : colors[role ?? 'primary']);
        this.painted.set(id, copy);
        return copy;
      };
      mesh.material = Array.isArray(original) ? original.map(shade) : shade(original);
    }
    this.light(lamps);
  }

  private light(lamps: Map<Mesh, { on: boolean; color: string | null }>) {
    for (const [mesh, halo] of this.halos)
      if (!lamps.get(mesh)?.on) {
        halo.removeFromParent();
        this.halos.delete(mesh);
      }
    for (const [mesh, lamp] of lamps) {
      const box = this.meshBoxes.get(mesh);
      if (!lamp.on || !box || this.halos.has(mesh)) continue;
      const halo = new Sprite(haloMaterial(lamp.color ?? lampColor(this.materials.get(mesh))));
      const size = box.getSize(new Vector3());
      halo.scale.setScalar(Math.max(size.x, size.y, size.z, 0.12) * 2.2);
      const center = box.getCenter(new Vector3());
      const reach = halo.scale.x * 0.5;
      // Kéo quầng về phía camera nửa cỡ quầng: đặt đúng tâm thì mặt thân xe cắt mất nửa quầng; vật khác che phía trước vẫn che
      halo.onBeforeRender = (_renderer, _scene, camera) => {
        const toward = camera.getWorldPosition(new Vector3()).sub(center).normalize().multiplyScalar(reach);
        halo.position.copy(
          halo.parent ? halo.parent.worldToLocal(center.clone().add(toward)) : center.clone().add(toward),
        );
        halo.updateMatrixWorld();
      };
      halo.renderOrder = 10;
      // Không chặn bấm chọn mảnh phía sau quầng
      halo.raycast = () => undefined;
      this.scene.add(halo);
      this.halos.set(mesh, halo);
    }
  }

  /** Về tư thế và vật liệu gốc, bỏ các bản sao vật liệu. */
  reset() {
    for (const halo of this.halos.values()) halo.removeFromParent();
    this.halos.clear();
    for (const object of this.moved) this.toRest(object);
    this.moved.clear();
    this.scene.updateMatrixWorld();
    for (const [mesh, original] of this.materials) mesh.material = original;
    for (const copy of this.painted.values()) copy.dispose();
    this.painted.clear();
  }
}

/** Trạng thái 0 – 100 % là thời điểm trên clip: 0 = khung đầu (tư thế nghỉ), 100 = khung cuối. Unity tính cùng cách. */
const stateSeconds = (level: number, clip: AnimationClip) =>
  (Math.min(Math.max(level, 0), 100) / 100) * clip.duration;

/** Bản sao vật liệu phát sáng: màu riêng, 'own' = màu của mảnh, 'off' = tắt hẳn, Color = viền sáng nhẹ để dễ thấy mảnh đang chạy. */
function glowing(material: Material, light: string | Color): Material {
  const copy = material.clone() as Material & { color?: Color; emissive?: Color; emissiveMap?: unknown };
  if (!copy.emissive) return copy;
  if (light instanceof Color) copy.emissive.lerp(light, 0.45);
  else if (light === 'off') copy.emissive.set(0, 0, 0);
  else {
    copy.emissiveMap = null;
    if (light !== 'own') copy.emissive.set(light);
    else if (copy.color) copy.emissive.copy(copy.color);
    copy.emissive.multiplyScalar(1.6);
  }
  return copy;
}

let haloTexture: CanvasTexture | null = null;
const haloMaterials = new Map<string, SpriteMaterial>();

/** Quầng tròn mờ dần ra mép, cộng sáng lên nền; dùng chung theo màu. */
function haloMaterial(color: string): SpriteMaterial {
  const cached = haloMaterials.get(color);
  if (cached) return cached;
  if (!haloTexture) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const context = canvas.getContext('2d');
    const gradient = context?.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient?.addColorStop(0, 'rgba(255,255,255,1)');
    gradient?.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    gradient?.addColorStop(1, 'rgba(255,255,255,0)');
    if (context && gradient) {
      context.fillStyle = gradient;
      context.fillRect(0, 0, 64, 64);
    }
    haloTexture = new CanvasTexture(canvas);
  }
  const material = new SpriteMaterial({
    map: haloTexture,
    color,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  haloMaterials.set(color, material);
  return material;
}

/** Màu quầng khi hoạt động không đặt màu: màu kính đèn nếu đậm (đèn hậu đỏ, xi nhan cam), còn kính trắng / xám thì vàng ấm. */
function lampColor(material: Material | Material[] | undefined): string {
  const first = Array.isArray(material) ? material[0] : material;
  const color = (first as (Material & { color?: Color }) | undefined)?.color;
  if (!color) return '#ffe9a8';
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  return hsl.s > 0.35 ? `#${color.clone().offsetHSL(0, 0, 0.15).getHexString()}` : '#ffe9a8';
}

export const roundVector = (v: Vector3): Vector => v.toArray().map((x) => Math.round(x * 1000) / 1000);
