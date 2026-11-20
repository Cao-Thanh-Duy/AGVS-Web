import { MEDIA } from '@/shared/constants/media';

// Hai xe của AGVS (baseline v7.0). Dùng chung cho hero 3D và mục Phương tiện.
export type VehicleId = 'f16d' | 'f4d';

export interface VehicleInfo {
  id: VehicleId;
  model: string;
  short: string;
  kind: string;
  summary: string;
  manual: string;
  lessonRange: string;
  lessons: readonly string[];
  facts: readonly { label: string; value: string }[];
}

export const VEHICLES: readonly VehicleInfo[] = [
  {
    id: 'f16d',
    model: 'BLISS-FOX F16D',
    short: 'F16D',
    kind: 'Xe kéo đẩy tàu bay dùng cần kéo',
    summary:
      'Nối cần kéo vào càng mũi A320, đẩy lùi rời vị trí đỗ và kéo tiến theo tuyến, giữ góc càng mũi trong giới hạn và làm theo hiệu lệnh của tổ lái.',
    manual: 'Giáo trình VJC-VJAA-M-096',
    lessonRange: 'G-01 – G-09',
    lessons: [
      'Kiểm tra xe và cần kéo',
      'Khởi động động cơ',
      'Tiến lùi, đổi chế độ lái',
      'Dừng đỗ, tắt máy',
      'Chạy kèm cần kéo',
      'Nối cần kéo với tàu bay',
      'Đẩy lùi A320',
      'Kéo tiến A320',
      'Lắp, tháo cần kéo',
    ],
    facts: [
      { label: 'Tàu bay', value: 'A320' },
      { label: 'Chế độ lái', value: '2WS · 4WS · Crab' },
      { label: 'Hộp số', value: '4 tiến · 3 lùi' },
    ],
  },
  {
    id: 'f4d',
    model: 'BLISS-FOX F4D',
    short: 'F4D',
    kind: 'Xe đầu kéo',
    summary:
      'Kéo đoàn dolly hành lý, hàng hoá và moóc GPU giữa các khu vực sân đỗ, giữ tốc độ theo từng vùng, lùi dolly vào ô và dừng đúng vị trí cạnh tàu bay.',
    manual: 'Giáo trình VJC-VJAA-M-095',
    lessonRange: 'T-01 – T-10',
    lessons: [
      'Kiểm tra xe',
      'Khởi động động cơ',
      'Tiến lùi, lái cơ bản',
      'Dừng đỗ, tắt máy',
      'Đưa dolly tới xe nâng ULD',
      'Đưa xe hàng tới băng chuyền',
      'Kéo moóc GPU',
      'Lùi dolly vào ô',
      'Nối, tháo rơ-moóc',
      'Kéo trên đường công vụ',
    ],
    facts: [
      { label: 'Kéo', value: 'Dolly · ULD · GPU' },
      { label: 'Số', value: 'L · D · N · R' },
      { label: 'Tàu bay', value: 'A320' },
    ],
  },
];

export const VEHICLE_BY_ID: Record<VehicleId, VehicleInfo> = {
  f16d: VEHICLES[0] as VehicleInfo,
  f4d: VEHICLES[1] as VehicleInfo,
};

// Ảnh đại diện khi chưa có 3D (mobile, máy không có WebGL, đang tải model)
export const VEHICLE_POSTER: Record<VehicleId, string> = {
  f16d: MEDIA.vehicles.f16d.front34,
  f4d: MEDIA.vehicles.f4d.side,
};
