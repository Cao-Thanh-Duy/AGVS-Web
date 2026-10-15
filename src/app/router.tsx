import { createBrowserRouter } from 'react-router';

import { LandingPage } from '@/features/landing';
import { StatusPage } from '@/shared/components/StatusPage';
import { ROUTES } from '@/shared/constants/routes';

// Mỗi feature mới: export page từ features/<name>/index.ts rồi khai báo route ở đây
export const router = createBrowserRouter([
  { path: ROUTES.home, element: <LandingPage /> },
  {
    // Placeholder — CB-2.2 thay bằng route đăng nhập + layout theo vai trò
    path: `${ROUTES.portal}/*`,
    element: (
      <StatusPage
        title="Cổng quản trị đang được xây dựng"
        message="Trang đăng nhập cho Admin, Training Manager và Instructor sẽ có ở bản tiếp theo."
      />
    ),
  },
  {
    path: '*',
    element: (
      <StatusPage title="Không tìm thấy trang" message="Đường dẫn này không tồn tại hoặc đã được đổi." />
    ),
  },
]);
