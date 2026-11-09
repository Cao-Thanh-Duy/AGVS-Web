import { Route, Routes } from 'react-router';

import { RequireAuth } from '@/features/auth';
import { ROUTES } from '@/shared/constants/routes';

import { NAV_ITEMS } from '../navigation';
import { ComingSoonPage } from '../pages/ComingSoonPage';
import { PortalHomePage } from '../pages/PortalHomePage';
import { PortalNotFoundPage } from '../pages/PortalNotFoundPage';

import { PortalLayout } from './PortalLayout';

/** Đường dẫn con, tương đối với /portal (vd. "/portal/users" → "users"). */
const relative = (to: string) => to.slice(ROUTES.portal.length + 1);

/**
 * Route con của /portal/*. Vai trò của từng route lấy từ NAV_ITEMS (một nguồn với sidebar).
 * Task WEB-xx: thay ComingSoonPage bằng page của feature tương ứng.
 */
export function PortalApp() {
  return (
    <RequireAuth>
      <Routes>
        <Route element={<PortalLayout />}>
          <Route index element={<PortalHomePage />} />
          <Route path={relative(ROUTES.profile)} element={<ComingSoonPage title="Hồ sơ" screen="P-13" />} />
          {NAV_ITEMS.filter((i) => i.to !== ROUTES.portal).map((item) => (
            <Route
              key={item.to}
              path={`${relative(item.to)}/*`}
              element={
                <RequireAuth roles={item.roles}>
                  <ComingSoonPage title={item.label} screen={item.screen} />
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
