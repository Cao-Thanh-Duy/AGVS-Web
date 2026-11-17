// Đường dẫn ảnh/video tĩnh trong public/media — xem public/media/README.md (quy ước thư mục + nguồn, giấy phép)
export const MEDIA = {
  // Logo riêng của AGVS Launcher, 256 px, góc trong suốt (cùng ảnh với AGVS_Laucher/public/media/images/brand).
  // Logo AGVS của hệ thống / bản mô phỏng là SVG: SimulationLogo (shared/components/BrandLogos.tsx)
  brand: {
    launcher: '/media/images/brand/launcher-logo.png',
  },
  // Nền hero: footage sạch, không chữ
  hero: {
    day: { video: '/media/videos/hero/apron-day.mp4', poster: '/media/images/hero/apron-day.jpg' },
    night: { video: '/media/videos/hero/apron-night.mp4', poster: '/media/images/hero/apron-night.jpg' },
  },
  // Trailer demo 5 chương (Giảng dạy → Xem kết quả), mở bằng nút "Xem trailer"
  trailer: {
    day: { video: '/media/videos/trailer/trailer-day.mp4', poster: '/media/images/trailer/trailer-day.jpg' },
    night: {
      video: '/media/videos/trailer/trailer-night.mp4',
      poster: '/media/images/trailer/trailer-night.jpg',
    },
  },
} as const;
