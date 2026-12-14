import type { ReactNode } from 'react';
import { Route, Routes } from 'react-router';

import { AuditLogPage } from '@/features/audit';
import { ProfilePage, RequireAuth } from '@/features/auth';
import { ClassesRoutes } from '@/features/classes';
import { CoursesRoutes } from '@/features/courses';
import { ExercisesRoutes, ReviewsRoutes } from '@/features/exercises';
import { ManualsPage } from '@/features/manuals';
import { ReleasesPage } from '@/features/releases';
import { ResultsRoutes } from '@/features/results';
import { ScenariosRoutes } from '@/features/scenarios';
import { SimulationSettingsPage } from '@/features/simulation-settings';
import { UsersPage } from '@/features/users';
import { VehiclesRoutes } from '@/features/vehicles';
import { ROUTES } from '@/shared/constants/routes';

import { NAV_ITEMS } from '../navigation';
import { ComingSoonPage } from '../pages/ComingSoonPage';
import { PortalHomePage } from '../pages/PortalHomePage';
import { PortalNotFoundPage } from '../pages/PortalNotFoundPage';

import { PortalLayout } from './PortalLayout';

/** Đường dẫn con, tương đối với /portal (vd. "/portal/users" → "users"). */
const relative = (to: string) => to.slice(ROUTES.portal.length + 1);

/** Màn hình đã làm, theo route của menu. Task WEB-xx: thêm một dòng ở đây thay cho ComingSoonPage. */
const PAGES: Partial<Record<string, ReactNode>> = {
  [ROUTES.vehicles]: <VehiclesRoutes />, // WEB-04, WEB-VEHICLE-CRUD
  [ROUTES.scenarios]: <ScenariosRoutes />, // WEB-04
  [ROUTES.simulationSettings]: <SimulationSettingsPage />, // WEB-05
  [ROUTES.exercises]: <ExercisesRoutes />, // WEB-06
  [ROUTES.reviews]: <ReviewsRoutes />, // WEB-07, WEB-REVIEW
  [ROUTES.courses]: <CoursesRoutes />, // WEB-COURSES
  [ROUTES.classes]: <ClassesRoutes />, // WEB-08
  [ROUTES.results]: <ResultsRoutes />, // WEB-09
  [ROUTES.auditLogs]: <AuditLogPage />, // WEB-10
  [ROUTES.releases]: <ReleasesPage />, // WEB-11
  [ROUTES.manuals]: <ManualsPage />, // WEB-MANUAL
  [ROUTES.users]: <UsersPage />, // WEB-03
};

/** Route con của /portal/*. Vai trò của từng route lấy từ NAV_ITEMS (một nguồn với sidebar). */
export function PortalApp() {
  return (
    <RequireAuth>
      <Routes>
        <Route element={<PortalLayout />}>
          <Route index element={<PortalHomePage />} />
          {/* P-13 Hồ sơ: mọi vai trò Portal, không nằm trong menu theo vai trò */}
          <Route path={relative(ROUTES.profile)} element={<ProfilePage />} />
          {NAV_ITEMS.filter((i) => i.to !== ROUTES.portal).map((item) => (
            <Route
              key={item.to}
              path={`${relative(item.to)}/*`}
              element={
                <RequireAuth roles={item.roles}>
                  {PAGES[item.to] ?? <ComingSoonPage title={item.label} />}
                </RequireAuth>
              }
            />
          ))}
          <Route path="*" element={<PortalNotFoundPage />} />
        </Route>
      </Routes>
    </RequireAuth>
  );
}
