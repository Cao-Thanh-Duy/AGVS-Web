import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type ProxyOptions } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // `npm run dev:mock` chạy Vite ở mode "mock": /api/v1 → Prism (spec không có tiền tố /api/v1 nên bỏ đi).
  // `npm run dev`: /api → Backend thật. Cùng tên miền với Web nên cookie agvs_rt (Path=/api/v1/auth) gửi kèm được.
  const proxy: Record<string, ProxyOptions> =
    mode === 'mock'
      ? {
          '/api/v1': {
            target: env.MOCK_PROXY_TARGET || 'http://127.0.0.1:4010',
            rewrite: (path: string) => path.replace(/^\/api\/v1/, ''),
          },
        }
      : { '/api': { target: env.API_PROXY_TARGET || 'http://localhost:5000', changeOrigin: false } };

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      // Giữ đồng bộ với "paths" trong tsconfig.app.json
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: { port: 5173, proxy },
  };
});
