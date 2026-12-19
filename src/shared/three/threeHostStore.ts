import { useSyncExternalStore } from 'react';

/*
 * Trạng thái của bộ vẽ 3D dùng chung (sharedRenderer). File này không nhập three.js: trang chưa có khung 3D thì không
 * phải tải chunk 3D.
 */
let failed = false;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const threeHost = {
  subscribe,
  /** WebGL không dựng được (máy cũ, driver): các khung 3D hiện ảnh tĩnh. */
  failed: () => failed,
  fail() {
    failed = true;
    listeners.forEach((listener) => listener());
  },
};

export function useThreeHost<T>(pick: () => T): T {
  return useSyncExternalStore(subscribe, pick);
}
