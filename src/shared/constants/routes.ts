import { env } from './env';

// Mọi đường dẫn của app. Không viết chuỗi route rải rác trong component.
export const ROUTES = {
  home: '/',
  login: '/login',
  portal: '/portal',
  users: '/portal/users',
  releases: '/portal/releases',
  manuals: '/portal/manuals',
  auditLogs: '/portal/audit-logs',
  vehicles: '/portal/vehicles',
  scenarios: '/portal/scenarios',
  simulationSettings: '/portal/simulation-settings',
  exercises: '/portal/exercises',
  reviews: '/portal/reviews',
  courses: '/portal/courses',
  classes: '/portal/classes',
  results: '/portal/results',
  profile: '/portal/profile',
} as const;

/**
 * Đường dẫn tới landing page (trang chủ, mục tải Launcher). Portal chạy ở tên miền riêng (agvs-portal.hisoft.vn) nên
 * từ Portal phải về tên miền chính bằng địa chỉ đầy đủ — dùng thẻ `<a href>`, không dùng `<Link>` của router.
 */
export function siteHref(path: string = ROUTES.home): string {
  return env.siteUrl + path;
}
