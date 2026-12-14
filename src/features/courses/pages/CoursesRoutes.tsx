import { Route, Routes } from 'react-router';

import { CourseDetailPage } from './CourseDetailPage';
import { CoursesPage } from './CoursesPage';

export function CoursesRoutes() {
  return (
    <Routes>
      <Route index element={<CoursesPage />} />
      <Route path=":id" element={<CourseDetailPage />} />
    </Routes>
  );
}
