import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  PerspectiveCamera,
  useGLTF,
} from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box3,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
  Vector3,
} from 'three';

import { MEDIA } from '@/shared/constants/media';
import { GLView } from '@/shared/three/GLView';

import type { VehicleId } from '../vehicles';

// Màu nhấn = --lp-accent (three.js không đọc được biến CSS)
const ACCENT = '#ffc400';

// Co xe vào khung: chiều dài tối đa FIT_LENGTH, chiều cao tối đa FIT_HEIGHT (F4D cao gần bằng dài → bị giới hạn theo
// chiều cao, nên trông nhỏ hơn F16D như xe thật)
const FIT_LENGTH = 5.4;
const FIT_HEIGHT = 2.3;

interface VehicleStageProps {
  vehicle: VehicleId;
  /** false khi khung 3D khuất màn hình → dừng vẽ cho nhẹ máy */
  active: boolean;
  reducedMotion: boolean;
  onReady: () => void;
}

function VehicleModel({ vehicle, onReady }: { vehicle: VehicleId; onReady: () => void }) {
  const { scene } = useGLTF(MEDIA.models[vehicle], MEDIA.dracoDecoder);
  const group = useRef<Group>(null);
  const maxAnisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy());

  // Đặt xe đứng trên mặt đất, tâm ở gốc, kích thước chuẩn hoá. Tính một lần cho mỗi model.
  const { scale, offset } = useMemo(() => {
    const box = new Box3().setFromObject(scene);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const s = Math.min(FIT_LENGTH / Math.max(size.x, size.z), FIT_HEIGHT / size.y);
    return { scale: s, offset: new Vector3(-center.x * s, -box.min.y * s, -center.z * s) };
  }, [scene]);

  useEffect(() => {
    scene.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      // Texture 2048 px nhìn nghiêng (chữ, logo trên thân xe) không nhoè: bật lọc dị hướng tối đa của GPU
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const map = (m as MeshStandardMaterial).map;
        if (map && map.anisotropy !== maxAnisotropy) {
          map.anisotropy = maxAnisotropy;
          map.needsUpdate = true;
        }
      }
    });
    onReady();
  }, [scene, onReady, maxAnisotropy]);

  // Đổi xe: thu nhỏ rồi nở ra thay vì bật cái một
  useEffect(() => {
    group.current?.scale.setScalar(0.82);
  }, [vehicle]);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const next = g.scale.x + (1 - g.scale.x) * Math.min(1, dt * 6);
    g.scale.setScalar(next);
  });

  return (
    <group ref={group}>
      <primitive object={scene} scale={scale} position={offset} />
    </group>
  );
}

/** Vòng sáng vàng dưới gầm xe, nhịp chậm như đèn báo trên sân đỗ. */
function GroundRing({ reducedMotion }: { reducedMotion: boolean }) {
  const ring = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current || reducedMotion) return;
    const t = clock.getElapsedTime();
    (ring.current.material as MeshBasicMaterial).opacity = 0.35 + Math.sin(t * 1.6) * 0.15;
  });
  return (
    <group position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh ref={ring}>
        <ringGeometry args={[3.05, 3.11, 128]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.4} />
      </mesh>
    </group>
  );
}

/**
 * Khung 3D: xe xoay chậm, kéo chuột / vuốt để xoay; không phóng to để trang vẫn cuộn được bằng con lăn.
 * Vẽ bằng bộ vẽ WebGL dùng chung (shared/three), không tạo WebGL riêng.
 */
export function VehicleStage({ vehicle, active, reducedMotion, onReady }: VehicleStageProps) {
  // Kéo xoay nghe chuột trên chính canvas của khung
  const [surface, setSurface] = useState<HTMLCanvasElement | null>(null);
  return (
    <GLView ref={setSurface} visible={active}>
      <PerspectiveCamera makeDefault position={[6.2, 2.5, 6.6]} fov={30} near={0.1} far={60} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[5, 8, 4]} intensity={1.6} />
      <directionalLight position={[-6, 3, -4]} intensity={0.5} color="#9fb4ff" />
      {/* Môi trường phản chiếu dựng bằng tấm sáng — không tải HDR từ mạng */}
      <Environment resolution={512} frames={1}>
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
        <Lightformer form="ring" color={ACCENT} intensity={1.2} position={[0, 1, -7]} scale={3} />
      </Environment>

      <Suspense fallback={null}>
        <VehicleModel key={vehicle} vehicle={vehicle} onReady={onReady} />
      </Suspense>
      <GroundRing reducedMotion={reducedMotion} />
      <ContactShadows position={[0, 0, 0]} opacity={0.6} scale={12} blur={2.6} far={4} resolution={1024} />

      {surface ? (
        <OrbitControls
          domElement={surface}
          target={[0, 0.9, 0]}
          enableZoom={false}
          enablePan={false}
          enableDamping
          autoRotate={!reducedMotion}
          autoRotateSpeed={0.9}
          minPolarAngle={0.95}
          maxPolarAngle={1.42}
        />
      ) : null}
    </GLView>
  );
}

// Tải trước model mặc định ngay khi chunk 3D được nạp
useGLTF.preload(MEDIA.models.f16d, MEDIA.dracoDecoder);
