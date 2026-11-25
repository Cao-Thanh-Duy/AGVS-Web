import { Route, Routes } from 'react-router';

import { ScenarioDetailPage } from './ScenarioDetailPage';
import { ScenariosPage } from './ScenariosPage';

/** /portal/scenarios và /portal/scenarios/:id (sơ đồ kịch bản) — một route gốc trong PortalApp, route con ở đây. */
export function ScenariosRoutes() {
  return (
    <Routes>
      <Route index element={<ScenariosPage />} />
      <Route path=":id" element={<ScenarioDetailPage />} />
    </Routes>
  );
}
