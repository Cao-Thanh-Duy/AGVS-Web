import { useCurrentUser } from '@/features/auth';

import { AdminDashboard } from './AdminDashboard';
import { StaffDashboard } from './StaffDashboard';

/** W-02 Tổng quan theo vai trò: Admin xem hệ thống, Training Manager / Instructor xem đào tạo. */
export function PortalHomePage() {
  const user = useCurrentUser();
  return user.role === 'ADMIN' ? <AdminDashboard /> : <StaffDashboard />;
}
