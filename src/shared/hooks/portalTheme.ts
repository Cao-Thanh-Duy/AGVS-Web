import { createContext, useContext } from 'react';

export type PortalTheme = 'light' | 'dark';

export interface PortalThemeValue {
  theme: PortalTheme;
  toggle: () => void;
}

export const PortalThemeContext = createContext<PortalThemeValue>({
  theme: 'light',
  toggle: () => undefined,
});

/** Giao diện sáng / tối của Portal (nút cạnh ảnh đại diện, mục trong menu tài khoản). */
export function usePortalTheme(): PortalThemeValue {
  return useContext(PortalThemeContext);
}

/** Đọc / ghi lựa chọn trên máy. Trình duyệt chặn bộ nhớ (chế độ riêng tư…) thì dùng mặc định, không báo lỗi. */
export function readPref(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writePref(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // không lưu được thì lần sau dùng mặc định
  }
}
