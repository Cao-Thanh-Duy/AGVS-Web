import { useEffect, useState } from 'react';

/** Thời điểm hiện tại, cập nhật mỗi giây. */
export function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}
