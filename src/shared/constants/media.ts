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
  // Ảnh thật 2 xe (đội xe Vietjet). F16D đã tách nền (4 góc); F4D chụp hông, còn nền bãi đỗ
  vehicles: {
    f16d: {
      front34: '/media/images/vehicles/f16d-front-34.webp',
      front: '/media/images/vehicles/f16d-front.webp',
      side: '/media/images/vehicles/f16d-side.webp',
      rear: '/media/images/vehicles/f16d-rear.webp',
    },
    f4d: {
      side: '/media/images/vehicles/f4d-side.webp',
    },
  },
} as const;
