# AGVS-Web

Landing page (tải Launcher, giới thiệu AGVS) + Web Portal quản trị cho hệ thống mô phỏng phương tiện mặt đất sân
bay AGVS.

## Chạy nhanh

```bash
nvm use            # Node 22
npm install
npm run dev:mock   # Prism mock http://127.0.0.1:4010 + web http://localhost:5173 (Portal: http://localhost:5173/login)
```

| Lệnh              | Việc                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------- |
| `npm run dev`     | web gọi Backend thật qua proxy `/api` → http://localhost:5000                           |
| `npm run build`   | kiểm tra type + build ra `dist/`                                                        |
| `npm run lint`    | ESLint, phải 0 warning                                                                  |
| `npm run gen:api` | sinh type từ `../AGVS-Backend/docs/api/openapi.yaml` (clone AGVS-Backend cạnh repo này) |

## Trước khi code

Đọc hết thư mục [`Agent-Rules/`](./Agent-Rules/00_READ_FIRST.md) (quy tắc, kiến trúc, giao diện, Git, tiến độ). Nhánh làm việc tách từ
`develop`; `main` là bản demo. Xong task thì cập nhật `Agent-Rules/03_PROGRESS.md`.

## Thêm một feature mới

1. Tạo `src/features/<ten-feature>/{api,components,pages,types}` + `index.ts`.
2. Hàm gọi API + hook React Query ở `api/<tenFeature>Api.ts`, dùng `http` từ `@/api/client`.
3. Export page qua `index.ts`, khai báo route ở `src/app/router.tsx`.
4. Ghi nhật ký vào `Agent-Rules/03_PROGRESS.md`.
