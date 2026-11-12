import { Route, Routes } from 'react-router';

import { ClassDetailPage } from './ClassDetailPage';
import { ClassesPage } from './ClassesPage';

export function ClassesRoutes() {
  return (
    <Routes>
      <Route index element={<ClassesPage />} />
      <Route path=":id" element={<ClassDetailPage />} />
    </Routes>
  );
}
