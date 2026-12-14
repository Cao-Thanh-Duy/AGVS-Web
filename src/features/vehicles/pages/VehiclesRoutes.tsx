import { Route, Routes } from 'react-router';

import { VehicleEditorPage } from './VehicleEditorPage';
import { VehiclesPage } from './VehiclesPage';

export function VehiclesRoutes() {
  return (
    <Routes>
      <Route index element={<VehiclesPage />} />
      <Route path=":id" element={<VehicleEditorPage />} />
    </Routes>
  );
}
