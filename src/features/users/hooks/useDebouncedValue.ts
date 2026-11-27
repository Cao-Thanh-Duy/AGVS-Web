import { useEffect, useState } from 'react';

/** Giá trị trễ <paramref name="delayMs"/> sau lần đổi cuối — để gọi API gợi ý khi người dùng ngừng gõ. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}
