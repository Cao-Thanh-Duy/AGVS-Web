/// <reference types="vite/client" />

// Thêm biến VITE_* mới thì khai báo type ở đây + thêm vào .env.example
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  /** Địa chỉ landing page khi Portal chạy ở tên miền riêng (vd. https://agvs.hisoft.vn); trống = cùng tên miền. */
  readonly VITE_SITE_URL?: string;
}

/** Mã băm nội dung file trong public/media (vite.config.ts) — dùng qua `media()` ở shared/constants/media.ts. */
declare const __MEDIA_HASHES__: Record<string, string>;

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
