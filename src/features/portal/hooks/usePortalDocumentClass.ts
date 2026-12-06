import { useLayoutEffect } from 'react';

/** Tiêu đề tab của mọi trang Portal (/login, /portal/*); landing giữ tiêu đề trong index.html. */
export const PORTAL_TITLE = 'AGVS Cổng quản lí';

/**
 * Gắn class `portal` lên <html> khi đang ở Portal: reset tối thiểu trong portal.css chỉ áp dưới html.portal.
 * Gắn ở <html> (không phải div gốc) vì Radix Dialog / Dropdown render thẳng vào <body>.
 * Đổi tiêu đề tab thành "AGVS Cổng quản lí"; rời Portal (về landing trong cùng tab) thì trả tiêu đề cũ.
 */
export function usePortalDocumentClass() {
  useLayoutEffect(() => {
    const html = document.documentElement;
    const previousTitle = document.title;
    html.classList.add('portal');
    document.title = PORTAL_TITLE;
    return () => {
      html.classList.remove('portal');
      document.title = previousTitle === PORTAL_TITLE ? LANDING_TITLE : previousTitle;
    };
  }, []);
}

// index.html đặt sẵn PORTAL_TITLE khi mở thẳng /portal, /login — lúc rời Portal thì về tiêu đề landing
const LANDING_TITLE = 'AGVS Mô phỏng phương tiện mặt đất sân bay';
