import { useLayoutEffect } from 'react';

/**
 * Gắn class `portal` lên <html> khi đang ở Portal: reset tối thiểu trong portal.css chỉ áp dưới html.portal.
 * Gắn ở <html> (không phải div gốc) vì Radix Dialog / Dropdown render thẳng vào <body>.
 */
export function usePortalDocumentClass() {
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.add('portal');
    return () => html.classList.remove('portal');
  }, []);
}
