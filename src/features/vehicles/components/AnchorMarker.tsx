import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Box3, Raycaster, Vector2, Vector3, type Mesh, type Object3D } from 'three';

import type { Vector } from '../types';
import { roundVector } from '../utils/modelAnimator';

import type { Orbit } from './ModelPlayback';

/** Bộ phận như máy chủ gửi: khoá cây và tên các node trong GLB. */
export interface AnchorPart {
  id: string;
  parentId?: string | null;
  nodes?: string[] | null;
}

export interface AnchorTarget {
  /** Mọi bộ phận của xe: cần cả cây để biết mảnh nào thuộc bộ phận nào, như Unity. */
  parts: readonly AnchorPart[];
  /** Bộ phận đang chọn và đang hiện cho học viên. */
  partId: string;
  /** Chấm đã đặt (hệ GLB); null = tự tính. */
  anchor: Vector | null;
  /** Lưu chấm; hỏng thì chấm về chỗ cũ. */
  onMove: (point: Vector) => Promise<unknown>;
  /**
   * Chấm bản mô phỏng tự đặt khi chưa có chấm Portal. Xe có sẵn (contract.64) lấy đúng điểm neo Unity xuất; bỏ trống = tính theo công thức
   * `CustomVehicleAssembler` như xe tự thêm.
   */
  defaults?: readonly Vector[];
  /** Bộ phận trong cabin: không xét thân xe che (nhìn từ ngoài luôn bị vách cabin che), kéo theo mảnh gần nhất của bộ phận trên tia chuột. */
  inside?: boolean;
}

const UP = new Vector3(0, 1, 0);

/** Hướng từ tâm xe ra bộ phận, bớt chiều cao — chép `CustomVehicleAssembler.Outward` của Unity. */
function outward(box: Box3, center: Vector3): Vector3 {
  const o = box.getCenter(new Vector3()).sub(center);
  o.y *= 0.35;
  return o.lengthSq() < 1e-8 ? UP.clone() : o.normalize();
}

/** Điểm trên mặt hộp bao theo hướng `dir` — chép `CustomVehicleAssembler.SurfacePoint`. */
function surfacePoint(box: Box3, dir: Vector3): Vector3 {
  const center = box.getCenter(new Vector3());
  const half = box.getSize(new Vector3()).multiplyScalar(0.5);
  let t = Number.MAX_VALUE;
  for (const i of [0, 1, 2] as const)
    if (Math.abs(dir.getComponent(i)) > 1e-4)
      t = Math.min(t, half.getComponent(i) / Math.abs(dir.getComponent(i)));
  if (t === Number.MAX_VALUE) t = 0;
  return center.addScaledVector(dir, t);
}

/**
 * Mảnh của từng bộ phận theo luật Unity: mỗi lưới thuộc node gần nhất (đi ngược lên cây) có trong danh sách node của một bộ phận.
 * `nameOf`: tên node gốc trong GLB.
 */
function meshesByPart(scene: Object3D, nameOf: Map<Object3D, string>, parts: readonly AnchorPart[]) {
  const owner = new Map<string, string>();
  for (const p of parts) for (const n of p.nodes ?? []) if (!owner.has(n)) owner.set(n, p.id);
  const own = new Map<string, Mesh[]>(parts.map((p) => [p.id, []]));
  scene.traverse((o) => {
    if (!(o as Mesh).isMesh) return;
    for (let at: Object3D | null = o; at && at !== scene; at = at.parent) {
      const name = nameOf.get(at);
      const id = name ? owner.get(name) : undefined;
      if (id) {
        own.get(id)?.push(o as Mesh);
        return;
      }
    }
  });
  return own;
}

function descendants(parts: readonly AnchorPart[], id: string): string[] {
  const out: string[] = [];
  const walk = (parent: string) => {
    for (const p of parts)
      if (p.parentId === parent && !out.includes(p.id)) {
        out.push(p.id);
        walk(p.id);
      }
  };
  walk(id);
  return out;
}

/**
 * Chấm của bộ phận ở màn Tìm hiểu (Duy 18/12, contract.63). Chưa đặt thì hiện đúng chỗ bản mô phỏng tự tính (bộ phận nhóm: mỗi bộ phận con một
 * chấm); kéo một chấm thì chỉ trượt trên mặt các mảnh của bộ phận và bộ phận con — ra ngoài thì chấm đứng ở điểm hợp lệ cuối cùng; thả ra thì
 * lưu đúng một chấm.
 */
export function AnchorMarker({
  scene,
  nameOf,
  target,
}: {
  scene: Object3D;
  nameOf: Map<Object3D, string>;
  target: AnchorTarget;
}) {
  const { camera, gl, invalidate } = useThree();
  const get = useThree((s) => s.get);
  const anchorKey = target.anchor?.join() ?? '';
  // Điểm đang kéo / chờ lưu, gắn với chấm đã lưu lúc bắt đầu kéo: lưu xong (anchor đổi) thì tự bỏ
  const [dragging, setDragging] = useState<{ point: Vector3; from: string } | null>(null);
  const last = useRef<Vector3 | null>(null);

  const { meshes, everything, defaults } = useMemo(() => {
    scene.updateMatrixWorld(true);
    const own = meshesByPart(scene, nameOf, target.parts);
    const family = [target.partId, ...descendants(target.parts, target.partId)];
    const all = family.flatMap((id) => own.get(id) ?? []);
    const center = new Box3().setFromObject(scene).getCenter(new Vector3());
    const boxOf = (list: Mesh[]) => list.reduce((b, m) => b.expandByObject(m), new Box3());
    const mine = own.get(target.partId) ?? [];
    let points: Vector3[];
    if (mine.length > 0) {
      const b = boxOf(mine);
      points = [surfacePoint(b, outward(b, center))];
    } else {
      // Nhóm: chấm ở từng bộ phận con có mảnh, nhích lên — như Unity
      const self = target.parts.find((p) => p.id === target.partId);
      const lift = self?.parentId ? 0.3 : 0.65;
      points = family
        .slice(1)
        .map((id) => own.get(id) ?? [])
        .filter((list) => list.length > 0)
        .map((list) => {
          const b = boxOf(list);
          return surfacePoint(b, outward(b, center)).addScaledVector(UP, (b.max.y - b.min.y) * 0.5 * lift);
        });
    }
    const every: Mesh[] = [];
    scene.traverse((o) => {
      if ((o as Mesh).isMesh) every.push(o as Mesh);
    });
    return { meshes: new Set(all), everything: every, defaults: points };
  }, [scene, nameOf, target.parts, target.partId]);

  const given = target.defaults;
  const fallback = useMemo(() => given?.map((v) => new Vector3().fromArray(v)), [given]);
  const saved = target.anchor ? [new Vector3().fromArray(target.anchor)] : (fallback ?? defaults);
  const inside = target.inside === true;
  const shown = dragging?.from === anchorKey ? [dragging.point] : saved;

  // Chấm là HTML nên luôn vẽ đè: bị thân xe che (bộ phận ở mặt khuất) thì làm mờ và không cho kéo
  const [covered, setCovered] = useState<string>('');
  useFrame(() => {
    const ray = new Raycaster();
    const flags = shown
      .map((p) => {
        const eye = camera.position;
        const dir = p.clone().sub(eye);
        const distance = dir.length();
        ray.set(eye, dir.normalize());
        ray.far = distance;
        const first = ray
          .intersectObjects(everything, false)
          .find((h) => h.object.layers.test(camera.layers));
        return !inside &&
          first &&
          first.distance < distance - Math.max(0.03, distance * 0.01) &&
          !meshes.has(first.object as Mesh)
          ? '1'
          : '0';
      })
      .join('');
    if (flags !== covered) setCovered(flags);
  });

  function hit(e: PointerEvent): Vector3 | null {
    const rect = gl.domElement.getBoundingClientRect();
    const ndc = new Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    const ray = new Raycaster();
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(everything, false).filter((h) => h.object.layers.test(camera.layers));
    // Trong cabin: lấy mảnh của bộ phận gần nhất trên tia (vách cabin luôn che phía trước)
    if (inside) return hits.find((h) => meshes.has(h.object as Mesh))?.point.clone() ?? null;
    // Chỉ nhận chỗ chuột chạm đầu tiên là mảnh của bộ phận: không bám xuyên qua thân xe ra mặt khuất
    const first = hits[0];
    return first && meshes.has(first.object as Mesh) ? first.point.clone() : null;
  }

  function start(e: ReactPointerEvent<HTMLButtonElement>, from: Vector3) {
    if (meshes.size === 0) return;
    e.preventDefault();
    e.stopPropagation();
    const orbit = get().controls as unknown as (Orbit & { enabled: boolean }) | null;
    if (orbit) orbit.enabled = false;
    last.current = from.clone();
    setDragging({ point: from.clone(), from: anchorKey });
    const move = (ev: PointerEvent) => {
      const point = hit(ev);
      // Ra ngoài mặt mảnh: giữ điểm hợp lệ cuối cùng
      if (!point) return;
      last.current = point;
      setDragging({ point, from: anchorKey });
      invalidate();
    };
    const end = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      if (orbit) orbit.enabled = true;
      if (last.current && !last.current.equals(from))
        // Lưu xong (dữ liệu đã tải lại) hoặc hỏng thì bỏ điểm kéo: không thì "Về chỗ tự động" sau đó hiện lại điểm cũ
        target.onMove(roundVector(last.current)).then(
          () => setDragging(null),
          () => setDragging(null),
        );
      else setDragging(null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  return (
    <>
      {shown.map((p, i) => (
        <Html key={i} position={p} center zIndexRange={[20, 0]}>
          <button
            type="button"
            disabled={covered[i] === '1'}
            aria-label="Chấm học viên bấm ở Tìm hiểu xe, kéo trên bộ phận để đổi chỗ"
            title={
              covered[i] === '1'
                ? 'Chấm đang ở mặt khuất. Xoay model để thấy rồi kéo.'
                : 'Chỗ học viên bấm ở Tìm hiểu xe. Kéo trên bộ phận để đổi chỗ.'
            }
            onPointerDown={(e) => start(e, p)}
            className="grid size-6 cursor-grab touch-none place-items-center rounded-full bg-black/35 active:cursor-grabbing disabled:cursor-default disabled:opacity-35"
          >
            <span className="size-3 rounded-full border-2 border-black/30 bg-white shadow" />
          </button>
        </Html>
      ))}
    </>
  );
}
