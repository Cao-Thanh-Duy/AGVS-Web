import { Route, Routes } from 'react-router';

import { ExerciseReviewPage } from './ExerciseEditorPage';
import { ReviewsPage } from './ReviewsPage';

/** /portal/reviews (hàng chờ) và /portal/reviews/:versionId (xem xét một bài, bố cục như xem bài tập). */
export function ReviewsRoutes() {
  return (
    <Routes>
      <Route index element={<ReviewsPage />} />
      <Route path=":versionId" element={<ExerciseReviewPage />} />
    </Routes>
  );
}
