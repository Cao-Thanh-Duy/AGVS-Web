import {
  BookOpenCheck,
  BookOpenText,
  ChartColumn,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  Layers,
  Library,
  LayoutDashboard,
  Map,
  Package,
  ScrollText,
  ShieldCheck,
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
  key: string;
  label: string | null;
  /** Biểu tượng của nhóm ở thanh bên (nhóm có tên). */
  icon?: LucideIcon;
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
    key: 'home',
    label: null,
    items: [
      { to: ROUTES.portal, label: 'Tổng quan', screen: 'W-02', icon: LayoutDashboard, roles: PORTAL_ROLES },
    ],
  },
  {
    key: 'admin',
    label: 'Quản trị hệ thống',
    icon: ShieldCheck,
    items: [
      { to: ROUTES.users, label: 'Người dùng', screen: 'W-03', icon: Users, roles: ['ADMIN'] },
      { to: ROUTES.releases, label: 'Bản phát hành', screen: 'W-15', icon: Package, roles: ['ADMIN'] },
      { to: ROUTES.auditLogs, label: 'Nhật ký hệ thống', screen: 'W-14', icon: ScrollText, roles: ['ADMIN'] },
    ],
  },
  {
    key: 'content',
    label: 'Nội dung mô phỏng',
    icon: Layers,
    items: [
      { to: ROUTES.vehicles, label: 'Xe và thiết bị', screen: 'W-04', icon: Truck, roles: [TM] },
      { to: ROUTES.scenarios, label: 'Kịch bản', screen: 'W-05', icon: Map, roles: [TM] },
      { to: ROUTES.manuals, label: 'Giáo trình', screen: 'W-16', icon: BookOpenText, roles: [TM] },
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
    key: 'training',
    label: 'Đào tạo',
    icon: BookOpenCheck,
    items: [
      { to: ROUTES.exercises, label: 'Bài tập', screen: 'W-07', icon: ClipboardList, roles: [TM, INS] },
      { to: ROUTES.reviews, label: 'Duyệt bài tập', screen: 'W-09', icon: ClipboardCheck, roles: [TM] },
      { to: ROUTES.courses, label: 'Khoá học', screen: 'W-17', icon: Library, roles: [TM, INS] },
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

/** Mục menu ứng với đường dẫn đang mở (mục dài nhất khớp tiền tố, để /portal/users/x vẫn thuộc Người dùng). */
export function matchNavItem(pathname: string, items: readonly NavItem[]): NavItem | undefined {
  return items
    .filter((i) => pathname === i.to || (i.to !== ROUTES.portal && pathname.startsWith(i.to + '/')))
    .sort((a, b) => b.to.length - a.to.length)[0];
}
