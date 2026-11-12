import { Route, Routes } from 'react-router';

import { ResultsPage } from './ResultsPage';
import { SessionDetailPage } from './SessionDetailPage';

export function ResultsRoutes() {
  return (
    <Routes>
      <Route index element={<ResultsPage />} />
      <Route path="sessions/:id" element={<SessionDetailPage />} />
    </Routes>
  );
}
