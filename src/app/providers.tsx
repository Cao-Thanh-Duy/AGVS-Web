import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

// CB-2.2 sẽ chốt cấu hình mặc định (retry theo mã lỗi, staleTime) + quy ước queryKey
export function AppProviders({ children }: { children: ReactNode }) {
  // useState để QueryClient không bị tạo lại khi HMR/re-render
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }),
  );
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
