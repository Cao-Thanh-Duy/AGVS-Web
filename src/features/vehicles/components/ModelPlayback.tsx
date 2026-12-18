import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import type { BufferGeometry } from 'three';
import {
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type Color,
  type PerspectiveCamera,
} from 'three';

import type { StepMotion } from '../types';
import { shownDuring, stepStarts, type PlaybackClock } from '../utils/actionTimeline';
import type { Guide, ModelAnimator } from '../utils/modelAnimator';

const FLY_SEC = 0.6;

export interface Orbit {
  target: Vector3;
  update: () => void;
}

interface Flight {
  position: [Vector3, Vector3];
  target: [Vector3, Vector3];
  k: number;
}

function flyTo(camera: PerspectiveCamera, controls: Orbit, flight: Flight, seconds: number): boolean {
  flight.k = Math.min(flight.k + seconds / FLY_SEC, 1);
  const k = flight.k * flight.k * (3 - 2 * flight.k);
  camera.position.lerpVectors(...flight.position, k);
  controls.target.lerpVectors(...flight.target, k);
  controls.update();
  return flight.k >= 1;
}

interface ModelPlaybackProps {
  animator: ModelAnimator;
  clock: PlaybackClock;
  colors: { primary: Color; secondary: Color; guide: Color };
  /** Cỡ phương tiện (mét), để mũi tên luôn vừa mắt. */
  size: number;
}

/** Chạy hoạt động trên model: đặt tư thế mỗi khung hình, đưa camera theo bước, mũi tên và nhãn. */
export function ModelPlayback({ animator, clock, colors, size }: ModelPlaybackProps) {
  const invalidate = useThree((s) => s.invalidate);
  const flight = useRef<Flight | null>(null);
  const flownStep = useRef<string | null>(null);
  // Chỉ vẽ lại React khi đổi bước hoặc nhãn hiện / ẩn, không phải mỗi khung hình
  const step = useSyncExternalStore(clock.subscribe, () => clock.get().step);
  const steps = useSyncExternalStore(clock.subscribe, () => clock.get().steps);
  const labels = useSyncExternalStore(clock.subscribe, () => {
    const s = clock.get();
    const time = s.time - (stepStarts(s.steps)[s.step] ?? 0);
    return (s.steps[s.step]?.motions ?? [])
      .flatMap((m, i) => (m.typeCode === 'LABEL' && shownDuring(m, time) ? [i] : []))
      .join();
  });

  useEffect(() => clock.subscribe(() => invalidate()), [clock, invalidate]);
  useEffect(() => {
    clock.setKeyframes((steps) => animator.keyframes(steps));
    return () => clock.setKeyframes(null);
  }, [animator, clock]);
  useEffect(
    () => () => {
      animator.reset();
      invalidate();
    },
    [animator, invalidate],
  );

  useFrame((state, delta) => {
    // Chỉ vẽ khi cần nên khung đầu tiên có thể cách khung trước rất lâu
    const seconds = Math.min(delta, 0.1);
    clock.tick(seconds);
    const s = clock.get();
    animator.apply(s.steps, s.time, colors);

    const camera = state.camera as PerspectiveCamera;
    const controls = state.controls as unknown as Orbit | null;
    const view = s.steps[s.step]?.camera;
    const key = `${s.step}:${view?.position.join()}:${view?.target.join()}`;
    if (key !== flownStep.current && s.playing) {
      flownStep.current = key;
      if (view && controls)
        flight.current = {
          position: [camera.position.clone(), new Vector3().fromArray(view.position)],
          target: [controls.target.clone(), new Vector3().fromArray(view.target)],
          k: 0,
        };
    }
    if (flight.current && controls) {
      if (flyTo(camera, controls, flight.current, seconds)) flight.current = null;
      state.invalidate();
    }
  });

  const motions = steps[step]?.motions ?? [];
  return (
    <>
      <MotionGuides
        animator={animator}
        motions={motions.filter((m) => m.params?.arrow === true)}
        color={colors.guide}
        size={size}
      />
      {labels
        .split(',')
        .filter(Boolean)
        .map((i) => {
          const m = motions[Number(i)];
          return m ? <MotionLabel key={i} animator={animator} motion={m} /> : null;
        })}
    </>
  );
}

function MotionLabel({ animator, motion }: { animator: ModelAnimator; motion: StepMotion }) {
  const group = useRef<Group>(null);
  useFrame(() => {
    const at = animator.anchor(motion);
    if (at) group.current?.position.copy(at);
  });
  return (
    <group ref={group}>
      <Html center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <span className="block -translate-y-5 rounded-full bg-primary px-3 py-1 text-xs font-semibold whitespace-nowrap text-primary-foreground">
          {String(motion.params?.text ?? '')}
        </span>
      </Html>
    </group>
  );
}

/** Mũi tên vẽ đè lên model để luôn thấy, kể cả khi trục nằm trong thân xe. */
function buildGuides(guides: Guide[], color: Color, size: number): Group {
  const group = new Group();
  const solid = new MeshBasicMaterial({ color, depthTest: false, transparent: true });
  const faint = new MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.45 });
  const add = (geometry: BufferGeometry, material = solid) => {
    const mesh = new Mesh(geometry, material);
    mesh.renderOrder = 10;
    mesh.raycast = () => undefined; // bấm xuyên qua để chọn mảnh phía sau
    group.add(mesh);
    return mesh;
  };
  const rod = (a: Vector3, b: Vector3, radius: number, material = solid) => {
    const mesh = add(new CylinderGeometry(radius, radius, Math.max(a.distanceTo(b), 1e-4), 8), material);
    mesh.position.lerpVectors(a, b, 0.5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize());
  };
  const width = size * 0.0022;
  for (const { kind, points, axis } of guides) {
    if (axis) {
      rod(...axis, width * 0.7, faint);
      add(new SphereGeometry(width * 2.4, 16, 12)).position.lerpVectors(...axis, 0.5);
    }
    const tip = points.at(-1);
    const before = points.at(-2);
    if (!tip || !before) continue;
    if (kind === 'line') rod(before, tip, width);
    else add(new TubeGeometry(new CatmullRomCurve3(points), 48, width, 8));
    const cone = add(new ConeGeometry(width * 3.5, width * 9, 16));
    cone.position.copy(tip);
    cone.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), tip.clone().sub(before).normalize());
  }
  return group;
}

function disposeGuides(group: Group) {
  for (const child of group.children) {
    const mesh = child as Mesh<BufferGeometry, MeshBasicMaterial>;
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
}

export function MotionGuides({
  animator,
  motions,
  color,
  size,
}: {
  animator: ModelAnimator;
  motions: readonly StepMotion[];
  color: Color;
  size: number;
}) {
  const invalidate = useThree((s) => s.invalidate);
  // So theo nội dung: danh sách lọc lại mỗi lần vẽ nên luôn là mảng mới
  const key = JSON.stringify(motions);
  const group = useMemo(
    () =>
      buildGuides(
        (JSON.parse(key) as StepMotion[]).flatMap((m) => animator.guides(m)),
        color,
        size,
      ),
    [animator, key, color, size],
  );
  useEffect(() => {
    invalidate();
    return () => disposeGuides(group);
  }, [group, invalidate]);
  return <primitive object={group} />;
}
