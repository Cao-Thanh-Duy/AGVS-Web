import { createBrowserRouter } from 'react-router';

import { LandingPage } from '@/features/landing';
import { StatusPage } from '@/shared/components/StatusPage';
import { ROUTES } from '@/shared/constants/routes';

// Portal (+ Tailwind CSS của nó) tải lười: Landing không phải tải JS/CSS của Portal.
const portal = () => import('@/features/portal');
const auth = () => import('@/features/auth');

// Mỗi feature mới: export page từ features/<name>/index.ts rồi khai báo route ở đây (Portal: trong PortalApp)
export const router = createBrowserRouter([
  { path: ROUTES.home, element: <LandingPage /> },
  {
    // Gốc chung /login + /portal/*: một AuthProvider, CSS Portal
    lazy: async () => ({ Component: (await portal()).PortalRoot }),
    // Hiện trong lúc tải lười gốc này ở lần mở trang đầu (thiếu thì React Router cảnh báo trong console).
    // Lúc này CSS Portal chưa tải nên không dùng class Tailwind.
    hydrateFallbackElement: <div role="status" aria-label="Đang tải…" style={{ minHeight: '100dvh' }} />,
    children: [
      { path: ROUTES.login, lazy: async () => ({ Component: (await auth()).LoginPage }) },
      { path: `${ROUTES.portal}/*`, lazy: async () => ({ Component: (await portal()).PortalApp }) },
    ],
  },
  {
    path: '*',
    element: (
      <StatusPage title="Không tìm thấy trang" message="Đường dẫn này không tồn tại hoặc đã được đổi." />
    ),
  },
]);
