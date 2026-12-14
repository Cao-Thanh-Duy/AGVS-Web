import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Object3D, Vector3, type Color } from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

import type { StepMotion, Vector } from '../types';
import { roundVector, type ModelAnimator } from '../utils/modelAnimator';

export type MotionParams = NonNullable<StepMotion['params']>;

/** Bắt dính khi kéo; giữ Shift thì kéo mịn. */
const SNAP = { slide: 0.05, slideFine: 0.01, turn: 5, turnFine: 1 };
const AXES = ['X', 'Y', 'Z'] as const;

const unit = (index: number, sign: number): Vector => [0, 1, 2].map((i) => (i === index ? sign : 0));
const snapped = (value: number, step: number) => Math.round(Math.round(value / step) * step * 1000) / 1000;
const numberOf = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const vectorOf = (v: unknown) =>
  Array.isArray(v) && v.length === 3 ? new Vector3(...(v as [number, number, number])) : null;

/** Góc đã kéo từ lúc bấm; @types/three chưa khai báo thuộc tính này. */
const angleOf = (c: TransformControls) => (c as unknown as { rotationAngle: number }).rotationAngle;

/** Chỉ giữ ba mũi tên / ba vòng: kéo theo mặt phẳng hay xoay tự do ra hướng chéo, học viên khó theo. */
function keepAxesOnly(controls: TransformControls) {
  controls.getHelper().traverse((group) => {
    for (const child of [...group.children])
      if (/^(XY|YZ|XZ|XYZ|XYZE|E)$/.test(child.name)) group.remove(child);
  });
}

interface MotionGizmoProps {
  animator: ModelAnimator;
  motion: StepMotion;
  /** Đang rê trên tay cầm: cú bấm đó không phải bấm chọn mảnh. */
  busy: RefObject<boolean>;
  color: Color;
  size: number;
  onChange: (params: MotionParams) => void;
}

/** Tay cầm kéo ngay trên model: mũi tên cho Trượt, vòng cho Xoay. Hướng luôn theo hệ của xe, kể cả mảnh đã xoay sẵn trong file. */
export function MotionGizmo({ animator, motion, busy, color, size, onChange }: MotionGizmoProps) {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const events = useThree((s) => s.events);
  const get = useThree((s) => s.get);
  const invalidate = useThree((s) => s.invalidate);
  const viewport = useThree((s) => s.size);
  const proxy = useMemo(() => new Object3D(), []);
  const latest = useRef({ motion, onChange });
  const base = useRef(new Vector3());
  const slide = motion.typeCode === 'TRANSLATE';
  const pieces = (motion.nodes ?? []).join('\n');
  const { params } = motion;
  const distance = numberOf(params?.toM);
  const degrees = numberOf(params?.toDeg);
  const axisKey = JSON.stringify(params?.axis ?? null);
  const pivotKey = JSON.stringify(params?.pivot ?? null);

  useEffect(() => {
    latest.current = { motion, onChange };
  });
  // Khung chỉ vẽ khi cần: dòng thời gian vừa mở làm khung thấp đi thì phải vẽ thêm một lần, không thì chữ số đo đứng sai chỗ
  useEffect(() => invalidate(), [viewport, invalidate]);

  // Đặt tay cầm ở đích của chuyển động; số sửa ở cột phải thì tay cầm cũng theo
  useEffect(() => {
    const names = pieces.split('\n');
    const pivot = slide ? null : vectorOf(JSON.parse(pivotKey));
    const box = animator.boxOf(slide ? names : names.slice(0, 1));
    base.current = pivot ?? box.getCenter(new Vector3());
    const axis = vectorOf(JSON.parse(axisKey))?.normalize();
    proxy.position.copy(base.current);
    if (slide && axis) proxy.position.addScaledVector(axis, distance);
    proxy.updateMatrixWorld();
    invalidate();
  }, [animator, proxy, pieces, slide, axisKey, pivotKey, distance, invalidate]);

  useEffect(() => {
    const controls = new TransformControls(
      camera,
      (events.connected as HTMLElement | undefined) ?? gl.domElement,
    );
    controls.setMode(slide ? 'translate' : 'rotate');
    controls.setSpace('world');
    controls.setSize(0.85);
    keepAxesOnly(controls);
    controls.attach(proxy);
    const helper = controls.getHelper();
    scene.add(helper);

    let fine = false;
    let startDegrees = 0;
    const onKey = (e: KeyboardEvent) => {
      fine = e.shiftKey;
    };
    const orbit = (on: boolean) => {
      const c = get().controls as unknown as { enabled: boolean } | null;
      if (c) c.enabled = on;
    };
    controls.addEventListener('change', () => invalidate());
    controls.addEventListener('axis-changed', () => {
      // Nhả chuột là hết trỏ tay cầm, nhưng sự kiện bấm của cú nhả đó tới sau
      if (controls.axis !== null) busy.current = true;
      else window.setTimeout(() => (busy.current = controls.axis !== null), 50);
    });
    controls.addEventListener('dragging-changed', (e) => orbit(!e.value));
    controls.addEventListener('mouseDown', () => {
      const m = latest.current.motion;
      const index = AXES.indexOf(controls.axis as 'X');
      // Kéo tiếp vòng đang dùng thì cộng vào góc đang có, đổi vòng thì tính từ 0
      const along = vectorOf(m.params?.axis)?.normalize().getComponent(Math.max(index, 0)) ?? 0;
      startDegrees = Math.abs(along) > 0.999 ? numberOf(m.params?.toDeg) * Math.sign(along) : 0;
    });
    controls.addEventListener('objectChange', () => {
      const index = AXES.indexOf(controls.axis as 'X');
      if (index < 0) return;
      const { motion: m, onChange: change } = latest.current;
      if (slide) {
        const moved = snapped(
          proxy.position.getComponent(index) - base.current.getComponent(index),
          fine ? SNAP.slideFine : SNAP.slide,
        );
        proxy.position.copy(base.current);
        proxy.position.setComponent(index, base.current.getComponent(index) + moved);
        change({ ...m.params, axis: unit(index, moved < 0 ? -1 : 1), toM: Math.abs(moved) });
      } else {
        const turned = startDegrees + (angleOf(controls) * 180) / Math.PI;
        proxy.quaternion.identity();
        change({
          ...m.params,
          axis: unit(index, 1),
          toDeg: snapped(turned, fine ? SNAP.turnFine : SNAP.turn),
        });
      }
    });
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    invalidate();
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      orbit(true);
      busy.current = false;
      scene.remove(helper);
      controls.detach();
      controls.dispose();
      invalidate();
    };
  }, [camera, scene, gl, events, get, invalidate, proxy, slide, busy]);

  return (
    <>
      <primitive object={proxy}>
        <Html center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <span className="block translate-y-10 rounded-full bg-primary px-2.5 py-0.5 font-mono text-xs whitespace-nowrap text-primary-foreground">
            {(slide ? distance : degrees).toLocaleString('vi-VN', {
              minimumFractionDigits: slide ? 2 : 0,
              maximumFractionDigits: 2,
            })}
            {slide ? ' m' : '°'}
          </span>
        </Html>
      </primitive>
      {slide ? null : (
        <HingeDots
          animator={animator}
          pieces={pieces}
          color={color}
          size={size}
          current={vectorOf(params?.pivot)}
          onPick={(pivot) => onChange({ ...params, pivot })}
        />
      )}
    </>
  );
}

/** Sáu chấm ở giữa các mép của mảnh: bấm là đặt tâm xoay (bản lề) vào mép đó. */
function HingeDots({
  animator,
  pieces,
  color,
  size,
  current,
  onPick,
}: {
  animator: ModelAnimator;
  pieces: string;
  color: Color;
  size: number;
  current: Vector3 | null;
  onPick: (pivot: Vector) => void;
}) {
  const points = useMemo(() => {
    const box = animator.boxOf(pieces.split('\n'));
    const center = box.getCenter(new Vector3());
    return [0, 1, 2].flatMap((i) =>
      [box.min, box.max].map((end) => center.clone().setComponent(i, end.getComponent(i))),
    );
  }, [animator, pieces]);
  return points.map((p, i) => (
    <mesh
      key={i}
      position={p}
      renderOrder={11}
      onClick={(e) => {
        e.stopPropagation();
        onPick(roundVector(p));
      }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      <sphereGeometry args={[size * (current && current.distanceTo(p) < 0.01 ? 0.01 : 0.006), 16, 12]} />
      <meshBasicMaterial color={color} depthTest={false} transparent opacity={0.9} />
    </mesh>
  ));
}
