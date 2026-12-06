import type { UserRole } from '@/features/auth';
import type { Schema } from '@/types/api';

type Dashboard = Schema<'Dashboard'>;

export interface DashboardTile {
  /** Field của schema Dashboard (GET /dashboard) — W-02 điền số liệu theo key này. */
  key: Exclude<keyof Dashboard, 'role' | 'recentSessions'>;
  label: string;
}

/** Ô số liệu W-02 theo vai trò — khớp mô tả từng field của schema `Dashboard` trong openapi.yaml. */
export const DASHBOARD_TILES: Record<Exclude<UserRole, 'TRAINEE'>, readonly DashboardTile[]> = {
  ADMIN: [
    { key: 'activeUserCount', label: 'Tài khoản đang hoạt động' },
    { key: 'publishedClientVersion', label: 'Phiên bản Launcher đang phát hành' },
  ],
  TRAINING_MANAGER: [
    { key: 'pendingReviewCount', label: 'Bài tập chờ duyệt' },
    { key: 'myDraftCount', label: 'Bản nháp của tôi' },
    { key: 'myClassCount', label: 'Lớp học' },
    { key: 'openAssignmentCount', label: 'Bài giao đang mở' },
  ],
  INSTRUCTOR: [
    { key: 'myDraftCount', label: 'Bản nháp của tôi' },
    { key: 'myReturnedCount', label: 'Bài bị trả lại' },
    { key: 'myClassCount', label: 'Lớp của tôi' },
    { key: 'openAssignmentCount', label: 'Bài giao đang mở' },
  ],
};
