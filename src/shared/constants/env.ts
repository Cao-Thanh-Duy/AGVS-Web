// Đọc biến môi trường MỘT chỗ duy nhất. Không gọi import.meta.env rải rác trong feature.
function required(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Thiếu biến môi trường ${name} — xem .env.example`);
  }
  return value;
}

export const env = {
  apiUrl: required('VITE_API_URL'),
  /** Landing page ở tên miền khác Portal (agvs.hisoft.vn ↔ agvs-portal.hisoft.vn); trống = cùng tên miền (dev, mock). */
  siteUrl: (import.meta.env.VITE_SITE_URL ?? '').replace(/\/+$/, ''),
  isDev: import.meta.env.DEV,
} as const;
