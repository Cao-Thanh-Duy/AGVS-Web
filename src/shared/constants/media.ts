/**
 * Đường dẫn file trong public/media kèm `?v=<mã băm nội dung>` (vite.config.ts): thay ảnh / clip trùng tên thì đường dẫn
 * đổi theo, Cloudflare và trình duyệt tải bản mới ngay thay vì giữ bản cũ.
 */
function media(path: string): string {
  const hash = __MEDIA_HASHES__[path];
  return hash ? `${path}?v=${hash}` : path;
}

// Đường dẫn ảnh/video tĩnh trong public/media — xem public/media/README.md (quy ước thư mục + nguồn, giấy phép)
export const MEDIA = {
  // Logo riêng của AGVS Launcher, 256 px, góc trong suốt (cùng ảnh với AGVS_Laucher/public/media/images/brand).
  // Logo AGVS của hệ thống / bản mô phỏng là SVG: SimulationLogo (shared/components/BrandLogos.tsx)
  brand: {
    launcher: media('/media/images/brand/launcher-logo.png'),
  },
  // Model 3D xuất từ project Unity (tools/vehicles-3d), nén Draco, ảnh bề mặt tối đa 1024 px (gltf-transform resize + draco, giữ
  // nguyên node) — giải nén bằng /draco/ (tự host, chạy offline)
  models: {
    f16d: media('/media/models/f16d.glb'),
    f4d: media('/media/models/f4d.glb'),
  },
  // Model + chấm mặc định của 5 xe / thiết bị có sẵn ở màn Tìm hiểu, Unity xuất (AGVS ▸ Portal ▸ Xuất model 5 xe có sẵn cho Web), nén
  // Draco + WebP 1024 px bằng gltf-transform: W-04 tab Chấm trên model (contract.64). Theo mã xe của Backend.
  explore: {
    parts: media('/media/models/explore/explore-parts.json'),
    model: (vehicleCode: string) => media(`/media/models/explore/${vehicleCode.toLowerCase()}.glb`),
  },
  dracoDecoder: '/draco/',
  // Hoạt cảnh xem trước kịch bản (S-09) xuất từ Unity — tools/lesson-previews; hình nhìn từ trên xuống, id như LessonPreviewArt
  previews: {
    data: media('/media/previews/lesson-previews.json'),
    sprite: (id: string) => media(`/media/previews/sprites/${id}.png`),
  },
  // Bản đồ sân đỗ cho đường chạy W-13, mỗi cảnh bài một ảnh nhìn thẳng từ trên xuống (có tàu bay / dolly của bài), chụp
  // trong Unity bằng tools/apron-maps (tự nhận diện cảnh, vùng phủ, điểm xuất phát) — đổi sân đỗ / thêm bài thì chạy lại công cụ
  apronMaps: {
    data: media('/media/images/results/maps/apron-maps.json'),
    image: (scene: string) => media(`/media/images/results/maps/${scene}.webp`),
  },
  // Clip nền đầu trang: 6 đoạn 2 s ghép từ các cảnh quay (12 s lặp liền, 1600 × 900), phát mờ sau tiêu đề trên màn ≥ 768 px
  hero: {
    video: media('/media/videos/hero/hero-loop.mp4'),
    poster: media('/media/images/hero/hero-loop.webp'),
  },
  // Ảnh chụp trong Unity cho 4 thẻ Hoạt động (1600 px)
  activities: {
    explore: media('/media/images/activities/tim-hieu-xe.webp'),
    learn: media('/media/images/activities/hoc-quy-trinh.webp'),
    practice: media('/media/images/activities/luyen-tap.webp'),
    assigned: media('/media/images/activities/bai-duoc-giao.webp'),
    reel: {
      video: media('/media/videos/activities/activities-reel.mp4'),
      poster: media('/media/images/activities/activities-reel.webp'),
    },
  },
  // Ảnh 2 xe chụp trong bản mô phỏng Unity, tách nền (nền trong suốt)
  vehicles: {
    f16d: {
      front34: media('/media/images/vehicles/f16d-front-34.webp'),
      front: media('/media/images/vehicles/f16d-front.webp'),
      side: media('/media/images/vehicles/f16d-side.webp'),
      rear: media('/media/images/vehicles/f16d-rear.webp'),
    },
    f4d: {
      side: media('/media/images/vehicles/f4d-side.webp'),
      front34: media('/media/images/vehicles/f4d-front-34.webp'),
    },
    // Thiết bị kéo đẩy (W-04 tab "Thiết bị kéo đẩy"), chụp trong cảnh Tìm hiểu thiết bị của Unity, nền trong suốt
    towbarAero: { front34: media('/media/images/vehicles/towbar-aero-front-34.webp') },
    towbarHydro: { front34: media('/media/images/vehicles/towbar-hydro-front-34.webp') },
    dolly: { front34: media('/media/images/vehicles/dolly-front-34.webp') },
  },
  // Clip 6 điều kiện quay trong Unity trên cùng tuyến đẩy lùi A320 (3,5 s lặp liền), poster = khung giữa clip
  conditions: {
    'day-clear': {
      video: media('/media/videos/conditions/day-clear.mp4'),
      poster: media('/media/images/conditions/day-clear.webp'),
    },
    'day-rain': {
      video: media('/media/videos/conditions/day-rain.mp4'),
      poster: media('/media/images/conditions/day-rain.webp'),
    },
    'day-fog': {
      video: media('/media/videos/conditions/day-fog.mp4'),
      poster: media('/media/images/conditions/day-fog.webp'),
    },
    'night-clear': {
      video: media('/media/videos/conditions/night-clear.mp4'),
      poster: media('/media/images/conditions/night-clear.webp'),
    },
    'night-rain': {
      video: media('/media/videos/conditions/night-rain.mp4'),
      poster: media('/media/images/conditions/night-rain.webp'),
    },
    'night-fog': {
      video: media('/media/videos/conditions/night-fog.mp4'),
      poster: media('/media/images/conditions/night-fog.webp'),
    },
  },
  // Cảnh kéo đẩy (F16D) và chở hàng (F4D) quay trong Unity, 1920 × 1080 (quay 2560 × 1440 rồi thu nhỏ), poster = khung đầu clip, thumb 480 px — mục Cảnh quay
  scenes: {
    'f16d-push-wide': {
      video: media('/media/videos/scenes/f16d-push-wide.mp4'),
      poster: media('/media/images/scenes/f16d-push-wide.webp'),
      thumb: media('/media/images/scenes/f16d-push-wide-thumb.webp'),
    },
    'f16d-push-close': {
      video: media('/media/videos/scenes/f16d-push-close.mp4'),
      poster: media('/media/images/scenes/f16d-push-close.webp'),
      thumb: media('/media/images/scenes/f16d-push-close-thumb.webp'),
    },
    'f16d-push-night': {
      video: media('/media/videos/scenes/f16d-push-night.mp4'),
      poster: media('/media/images/scenes/f16d-push-night.webp'),
      thumb: media('/media/images/scenes/f16d-push-night-thumb.webp'),
    },
    'f4d-tow-side': {
      video: media('/media/videos/scenes/f4d-tow-side.mp4'),
      poster: media('/media/images/scenes/f4d-tow-side.webp'),
      thumb: media('/media/images/scenes/f4d-tow-side-thumb.webp'),
    },
    'f4d-tow-front': {
      video: media('/media/videos/scenes/f4d-tow-front.mp4'),
      poster: media('/media/images/scenes/f4d-tow-front.webp'),
      thumb: media('/media/images/scenes/f4d-tow-front-thumb.webp'),
    },
    'f4d-tow-rain': {
      video: media('/media/videos/scenes/f4d-tow-rain.mp4'),
      poster: media('/media/images/scenes/f4d-tow-rain.webp'),
      thumb: media('/media/images/scenes/f4d-tow-rain-thumb.webp'),
    },
  },
} as const;
