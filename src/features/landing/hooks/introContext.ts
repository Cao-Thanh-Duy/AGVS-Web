import { createContext, useContext } from 'react';

/** true khi màn hình chờ đã trượt lên — hiệu ứng xuất hiện ở hero/header chỉ chạy sau mốc này. */
export const IntroContext = createContext(true);

export function useIntroReady() {
  return useContext(IntroContext);
}
