import {
  ChartColumn,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Map,
  Package,
  ScrollText,
  SlidersHorizontal,
  Truck,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { PORTAL_ROLES, type UserRole } from '@/features/auth';
import { ROUTES } from '@/shared/constants/routes';

export interface NavItem {
  to: string;
  label: string;
  /** Mã màn hình trong SRS v7.0 (W-xx) — để đối chiếu wireframe / test case. */
  screen: string;
  icon: LucideIcon;
  roles: readonly UserRole[];
}

export interface NavGroup {
  label: string | null;
  items: readonly NavItem[];
}

const TM = 'TRAINING_MANAGER' as const;
const INS = 'INSTRUCTOR' as const;

/**
 * Menu Portal theo vai trò — SRS v7.0 Table 7. Admin chỉ quản lý tài khoản / bản phát hành / nhật ký (BR-12),
 * không vào nghiệp vụ đào tạo. Đây cũng là nguồn vai trò cho route guard (PortalApp), giữ một chỗ duy nhất.
 * UI chỉ ẩn / hiện; Backend mới là nơi kiểm quyền.
 */
export const NAV_GROUPS: readonly NavGroup[] = [
  {
    label: null,
    items: [
      { to: ROUTES.portal, label: 'Tổng quan', screen: 'W-02', icon: LayoutDashboard, roles: PORTAL_ROLES },
    ],
  },
  {
    label: 'Quản trị hệ thống',
    items: [
      { to: ROUTES.users, label: 'Người dùng', screen: 'W-03', icon: Users, roles: ['ADMIN'] },
      { to: ROUTES.releases, label: 'Bản phát hành', screen: 'W-15', icon: Package, roles: ['ADMIN'] },
      { to: ROUTES.auditLogs, label: 'Nhật ký hệ thống', screen: 'W-14', icon: ScrollText, roles: ['ADMIN'] },
    ],
  },
  {
    label: 'Nội dung mô phỏng',
    items: [
      { to: ROUTES.vehicles, label: 'Phương tiện', screen: 'W-04', icon: Truck, roles: [TM] },
      { to: ROUTES.scenarios, label: 'Kịch bản', screen: 'W-05', icon: Map, roles: [TM] },
      {
        to: ROUTES.simulationSettings,
        label: 'Cấu hình mô phỏng',
        screen: 'W-06',
        icon: SlidersHorizontal,
        roles: [TM],
      },
    ],
  },
  {
    label: 'Đào tạo',
    items: [
      { to: ROUTES.exercises, label: 'Bài tập', screen: 'W-07', icon: ClipboardList, roles: [TM, INS] },
      { to: ROUTES.reviews, label: 'Duyệt bài tập', screen: 'W-09', icon: ClipboardCheck, roles: [TM] },
      { to: ROUTES.classes, label: 'Lớp học', screen: 'W-10', icon: GraduationCap, roles: [TM, INS] },
      { to: ROUTES.results, label: 'Kết quả học viên', screen: 'W-12', icon: ChartColumn, roles: [TM, INS] },
    ],
  },
];

/** Menu của một vai trò: bỏ mục và nhóm không được thấy. */
export function navForRole(role: UserRole): NavGroup[] {
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => i.roles.includes(role)) })).filter(
    (g) => g.items.length > 0,
  );
}

export const NAV_ITEMS: readonly NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
