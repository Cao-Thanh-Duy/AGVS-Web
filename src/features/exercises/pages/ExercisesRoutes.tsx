import { Route, Routes } from 'react-router';

import { ExerciseEditorPage } from './ExerciseEditorPage';
import { ExercisesPage } from './ExercisesPage';

/** /portal/exercises, /new, /:id/edit — một route gốc trong PortalApp, route con ở đây. */
export function ExercisesRoutes() {
  return (
    <Routes>
      <Route index element={<ExercisesPage />} />
      <Route path="new" element={<ExerciseEditorPage />} />
      <Route path=":id/edit" element={<ExerciseEditorPage />} />
    </Routes>
  );
}
