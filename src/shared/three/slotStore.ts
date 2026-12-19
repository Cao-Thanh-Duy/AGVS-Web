import type { ReactNode } from 'react';

export interface Slot {
  canvas: HTMLCanvasElement;
  children: ReactNode;
  /** false = giữ cảnh nhưng ngừng vẽ (khung khuất / thẻ không được chọn). */
  visible: boolean;
  /** Cảnh của khung lỗi (vd. không tải được model): khung đó tự hiện ảnh tĩnh. */
  onError?: () => void;
}

/** Các khung 3D đang có trên trang, đọc bởi bộ vẽ dùng chung (SharedScene). */
export const slots = new Map<string, Slot>();
const listeners = new Set<() => void>();
let version = 0;

export const subscribeSlots = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const slotsVersion = () => version;

export function setSlot(id: string, slot: Slot | null) {
  if (slot) slots.set(id, slot);
  else slots.delete(id);
  version += 1;
  listeners.forEach((listener) => listener());
}
