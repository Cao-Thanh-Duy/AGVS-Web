/// <reference types="vite/client" />

// Thêm biến VITE_* mới thì khai báo type ở đây + thêm vào .env.example
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
