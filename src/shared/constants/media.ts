// Đường dẫn ảnh/video tĩnh trong public/media — xem public/media/README.md (quy ước thư mục + nguồn, giấy phép)
export const MEDIA = {
  // Logo riêng của AGVS Launcher, 256 px, góc trong suốt (cùng ảnh với AGVS_Laucher/public/media/images/brand).
  // Logo AGVS của hệ thống / bản mô phỏng là SVG: SimulationLogo (shared/components/BrandLogos.tsx)
  brand: {
    launcher: '/media/images/brand/launcher-logo.png',
  },
  // Model 3D xuất từ project Unity (tools/vehicles-3d), nén Draco — giải nén bằng /draco/ (tự host, chạy offline)
  models: {
    f16d: '/media/models/f16d.glb',
    f4d: '/media/models/f4d.glb',
  },
  dracoDecoder: '/draco/',
  // Ảnh 2 xe chụp trong bản mô phỏng Unity, tách nền (nền trong suốt)
  vehicles: {
    f16d: {
      front34: '/media/images/vehicles/f16d-front-34.webp',
      front: '/media/images/vehicles/f16d-front.webp',
      side: '/media/images/vehicles/f16d-side.webp',
      rear: '/media/images/vehicles/f16d-rear.webp',
    },
    f4d: {
      side: '/media/images/vehicles/f4d-side.webp',
      front34: '/media/images/vehicles/f4d-front-34.webp',
    },
  },
  // Clip 6 điều kiện quay trong Unity trên cùng tuyến đẩy lùi A320 (3,5 s lặp liền), poster = khung giữa clip
  conditions: {
    'day-clear': {
      video: '/media/videos/conditions/day-clear.mp4',
      poster: '/media/images/conditions/day-clear.webp',
    },
    'day-rain': {
      video: '/media/videos/conditions/day-rain.mp4',
      poster: '/media/images/conditions/day-rain.webp',
    },
    'day-fog': {
      video: '/media/videos/conditions/day-fog.mp4',
      poster: '/media/images/conditions/day-fog.webp',
    },
    'night-clear': {
      video: '/media/videos/conditions/night-clear.mp4',
      poster: '/media/images/conditions/night-clear.webp',
    },
    'night-rain': {
      video: '/media/videos/conditions/night-rain.mp4',
      poster: '/media/images/conditions/night-rain.webp',
    },
    'night-fog': {
      video: '/media/videos/conditions/night-fog.mp4',
      poster: '/media/images/conditions/night-fog.webp',
    },
  },
} as const;
