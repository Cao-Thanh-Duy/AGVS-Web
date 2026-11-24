import { Route, Routes } from 'react-router';

import { ExerciseEditorPage } from './ExerciseEditorPage';
import { ExercisesPage } from './ExercisesPage';
import { ExerciseViewPage } from './ExerciseViewPage';

/** /portal/exercises, /new, /:id (xem), /:id/edit — một route gốc trong PortalApp, route con ở đây. */
export function ExercisesRoutes() {
  return (
    <Routes>
      <Route index element={<ExercisesPage />} />
      <Route path="new" element={<ExerciseEditorPage />} />
      <Route path=":id" element={<ExerciseViewPage />} />
      <Route path=":id/edit" element={<ExerciseEditorPage />} />
    </Routes>
  );
}
