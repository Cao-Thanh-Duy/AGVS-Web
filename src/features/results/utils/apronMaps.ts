import { MEDIA } from '@/shared/constants/media';

/** Toạ độ thế giới Unity (mét), +z lên trên — cùng hệ với telemetry phiên tập. */
export interface MapBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * apron-maps.json do `tools/apron-maps` sinh từ Unity: mỗi cảnh bài một bản đồ (có tàu bay / dolly đặt sẵn của bài),
 * `base` = bản đồ chỉ có sân đỗ cho phiên không tra được cảnh.
 */
export interface ApronMapManifest {
  base: string;
  maps: Record<string, { bounds: MapBounds; width: number; height: number }>;
  scenarios: {
    key: string;
    code: string;
    variant: string;
    branch: string;
    scene: string;
    start: [number, number] | null;
  }[];
}

export interface ApronMap {
  scene: string;
  image: string;
  bounds: MapBounds;
}

/** "S07-F16D-PushbackA320" → "S07-F16D" (khoá trong apron-maps.json, như hoạt cảnh xem trước). */
const scenarioKey = (code: string) => code.split('-').slice(0, 2).join('-');

/**
 * Bản đồ cho phiên: cảnh của mã kịch bản giai đoạn đầu; một mã có nhiều cảnh (bản 2, nhánh ĐI / VỀ) thì lấy cảnh có điểm
 * xuất phát gần điểm đầu đường chạy nhất; không tra được thì bản đồ nền.
 */
export function pickApronMap(
  manifest: ApronMapManifest,
  codes: readonly string[],
  first?: { x: number; z: number },
): ApronMap | null {
  const keys = codes.map(scenarioKey);
  const candidates = manifest.scenarios.filter((s) => keys[0] === s.key && manifest.maps[s.scene]);
  let scene = candidates[0]?.scene ?? manifest.base;
  if (first && candidates.length > 1) {
    let best = Infinity;
    for (const c of candidates) {
      if (!c.start) continue;
      const d = Math.hypot(c.start[0] - first.x, c.start[1] - first.z);
      if (d < best) {
        best = d;
        scene = c.scene;
      }
    }
  }
  const map = manifest.maps[scene];
  return map ? { scene, image: MEDIA.apronMaps.image(scene), bounds: map.bounds } : null;
}
