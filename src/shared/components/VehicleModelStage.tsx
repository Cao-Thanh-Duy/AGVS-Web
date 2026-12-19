import { ContactShadows, Environment, Lightformer, PerspectiveCamera, useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Box3, type Group, type Mesh, type MeshStandardMaterial, Vector3 } from 'three';

import { MEDIA } from '@/shared/constants/media';
import { LAP_MS, type VehicleModelId } from '@/shared/constants/vehicleModels';
import { GLView } from '@/shared/three/GLView';

// Co xe vào khung như ở landing: F4D cao gần bằng dài nên trông nhỏ hơn F16D như xe thật
const FIT_LENGTH = 5.4;
const FIT_HEIGHT = 2.3;

export interface VehicleModelStageProps {
  vehicle: VehicleModelId;
  /** Gọi một lần khi xe xoay đủ một vòng (màn đăng nhập dùng để đổi xe). */
  onLap?: () => void;
  /** Model đã dựng xong (bỏ ảnh tĩnh đang che chỗ). */
  onReady?: () => void;
  /** Không dựng được cảnh (vd. không tải được model). */
  onError?: () => void;
  /** false = dừng vẽ (khung khuất / thẻ không được chọn) cho nhẹ máy. */
  active?: boolean;
}

function VehicleModel({
  vehicle,
  onLap,
  onReady,
}: {
  vehicle: VehicleModelId;
  onLap?: () => void;
  onReady?: () => void;
}) {
  const { scene: source } = useGLTF(MEDIA.models[vehicle], MEDIA.dracoDecoder);
  // bản sao riêng cho mỗi khung: cùng một model có thể hiện ở hai khung 3D một lúc
  const scene = useMemo(() => source.clone(true), [source]);
  const spin = useRef<Group>(null);
  const started = useRef<number | null>(null);
  const lapped = useRef(false);
  const maxAnisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy());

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
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const map = (m as MeshStandardMaterial).map;
        if (map && map.anisotropy !== maxAnisotropy) {
          map.anisotropy = maxAnisotropy;
          map.needsUpdate = true;
        }
      }
    });
  }, [scene, maxAnisotropy]);

  useEffect(() => onReady?.(), [scene, onReady]);

  // Xoay đều một vòng mỗi LAP_MS (theo thời gian, không theo số khung hình), nở ra lúc mới hiện, hết vòng đầu thì báo
  useFrame(({ clock }) => {
    const g = spin.current;
    if (!g) return;
    const now = clock.getElapsedTime() * 1000;
    started.current ??= now;
    const t = (now - started.current) / LAP_MS;
    g.rotation.y = -0.6 + t * Math.PI * 2;
    const grow = Math.min(1, (now - started.current) / 600);
    g.scale.setScalar(0.85 + 0.15 * (1 - (1 - grow) ** 3));
    if (t >= 1 && !lapped.current) {
      lapped.current = true;
      onLap?.();
    }
  });

  return (
    <group ref={spin}>
      <primitive object={scene} scale={scale} position={offset} />
    </group>
  );
}

/**
 * Khung 3D một xe xoay tròn, không kéo / phóng (để khỏi lẫn với thao tác trang). Tải lười qua VehicleModelView.
 * Vẽ bằng bộ vẽ WebGL dùng chung (shared/three), không tạo WebGL riêng.
 */
export function VehicleModelStage({
  vehicle,
  onLap,
  onReady,
  onError,
  active = true,
}: VehicleModelStageProps) {
  return (
    <GLView visible={active} onError={onError}>
      <PerspectiveCamera
        makeDefault
        position={[6.4, 2.3, 6.8]}
        fov={30}
        near={0.1}
        far={60}
        onUpdate={(camera) => camera.lookAt(0, 0.9, 0)}
      />
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 8, 4]} intensity={1.7} />
      <directionalLight position={[-6, 3, -4]} intensity={0.6} color="#9fb4ff" />
      {/* Môi trường phản chiếu dựng bằng tấm sáng, không tải HDR từ mạng */}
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
      <Suspense fallback={null}>
        <VehicleModel key={vehicle} vehicle={vehicle} onLap={onLap} onReady={onReady} />
      </Suspense>
      <ContactShadows position={[0, 0, 0]} opacity={0.7} scale={12} blur={2.4} far={4} resolution={512} />
    </GLView>
  );
}

// Tải sẵn cả hai xe khi chunk 3D được nạp, đổi xe không phải chờ
useGLTF.preload(MEDIA.models.f16d, MEDIA.dracoDecoder);
useGLTF.preload(MEDIA.models.f4d, MEDIA.dracoDecoder);
