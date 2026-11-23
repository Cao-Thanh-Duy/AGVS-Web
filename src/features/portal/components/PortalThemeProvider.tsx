import { useLayoutEffect, useMemo, useState, type ReactNode } from 'react';

import { PortalThemeContext, readPref, writePref, type PortalTheme } from '@/shared/hooks/portalTheme';

const STORAGE_KEY = 'agvs.portal.theme';

/**
 * Gắn data-theme lên <html> (cùng chỗ với class `portal`) để cả hộp thoại / menu Radix render ở <body> cũng đổi màu.
 * Rời Portal thì gỡ thuộc tính: Landing luôn giữ giao diện của mình.
 */
export function PortalThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<PortalTheme>(() =>
    readPref(STORAGE_KEY) === 'dark' ? 'dark' : 'light',
  );

  useLayoutEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = theme;
    return () => {
      delete html.dataset.theme;
    };
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      toggle: () =>
        setTheme((t) => {
          const next: PortalTheme = t === 'dark' ? 'light' : 'dark';
          writePref(STORAGE_KEY, next);
          return next;
        }),
    }),
    [theme],
  );

  return <PortalThemeContext.Provider value={value}>{children}</PortalThemeContext.Provider>;
}
