import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type ProxyOptions } from 'vite';

/**
 * Mã băm nội dung (8 ký tự) của mỗi file trong public/media → `?v=` trên đường dẫn (shared/constants/media.ts).
 * public/ không qua bundler nên tên file không đổi; thay ảnh / clip trùng tên mà không có `?v=` thì Cloudflare
 * và trình duyệt vẫn trả bản cũ tới 4 giờ.
 */
function mediaHashes(): Record<string, string> {
  const root = fileURLToPath(new URL('./public', import.meta.url));
  const out: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else
        out['/' + relative(root, full).split(sep).join('/')] = createHash('sha1')
          .update(readFileSync(full))
          .digest('hex')
          .slice(0, 8);
    }
  };
  walk(join(root, 'media'));
  return out;
}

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
    define: { __MEDIA_HASHES__: JSON.stringify(mediaHashes()) },
    resolve: {
      // Giữ đồng bộ với "paths" trong tsconfig.app.json
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: { port: 5173, proxy },
    build: {
      rollupOptions: {
        output: {
          // Worker pdf.js là file .mjs; nginx mặc định không có kiểu MIME cho .mjs (trả application/octet-stream) nên
          // trình duyệt từ chối nạp module worker → đổi đuôi thành .js khi build.
          assetFileNames: (info) =>
            (info.names[0] ?? '').endsWith('.mjs')
              ? 'assets/[name]-[hash].js'
              : 'assets/[name]-[hash][extname]',
        },
      },
    },
  };
});
