# PROGRESS.md — Tiến độ AGVS-Web

> Agent/thành viên: đọc mục **Đang mở** + 3 mục nhật ký mới nhất trước khi code. Xong việc thì thêm mục nhật ký
> MỚI LÊN ĐẦU (dùng mẫu cuối file) và cập nhật bảng trạng thái. Đổi quy ước → sửa cả `AGENTS.md`.

## Trạng thái task Web

| Task   | Nội dung                                           | Trạng thái | Ghi chú                            |
| ------ | -------------------------------------------------- | ---------- | ---------------------------------- |
| CB-2.1 | Khởi tạo, cấu trúc thư mục, tooling + Landing page | ✅ Xong    | 15/10                              |
| CB-2.2 | Lớp gọi API, xác thực, phân quyền route            | ⏳ Chưa    | phụ thuộc 0.3 (openapi chính thức) |
| CB-2.3 | Theme MUI, layout, component dùng chung            | ⏳ Chưa    | phụ thuộc 0.6 (wireframe)          |
| CB-2.4 | Trang CRUD mẫu (Vehicles)                          | ⏳ Chưa    |                                    |
| 1.6    | Đăng nhập + layout theo vai trò                    | ⏳ Chưa    |                                    |
| 1.7    | Quản lý người dùng + import Excel                  | ⏳ Chưa    |                                    |
| 1.8    | Phương tiện, kịch bản, tham số chấm điểm           | ⏳ Chưa    |                                    |

## Đang mở

### Cần chốt với Backend (task 0.3)

- [ ] **`GET /launcher/releases/latest`** (public, không token) cho nút tải trên Landing. Web đang đề xuất trong
      `mock/openapi.yaml` — schema `LauncherRelease { version, fileName, downloadUrl, sizeBytes, sha256, platform,
releasedAt, notes[] }`. Khác `GET /releases/latest` (bản Unity, Launcher gọi có token).
- [ ] **`GET /health`** public `{ status, version }` — Landing dùng để hiện chấm "Máy chủ hoạt động".
- [ ] Khi có `openapi.yaml` chính thức ở AGVS-Backend `/docs`: thay `mock/openapi.yaml`, chạy `npm run gen:api`.

### Việc kỹ thuật còn treo

- [ ] `.env.production` đang để `VITE_API_URL=/api` (giả định reverse proxy cùng domain) — đổi khi có domain.
- [ ] Landing chưa có ảnh render xe thật; đang dùng sơ đồ SVG nét đơn. Có ảnh từ Unity thì thêm vào `Vehicles`.
- [ ] Bundle JS ~420 KB (chưa gzip). Khi thêm Portal: lazy-load route `/portal/*` để Landing không phải tải MUI.
- [ ] `npm audit` báo lỗ hổng ở dependency của Prism (chỉ devDependency, không vào bundle) — theo dõi, chưa xử lý.

## Nhật ký (mới nhất ở trên)

### 2026-10-15 · CB-2.1 · Khởi tạo code base + Landing page

**Đã làm**

- Vite 8 + React 19 + TS 5.9 strict (`noUncheckedIndexedAccess`). Alias `@/` (tsconfig + vite).
- Cấu trúc `src/app`, `src/api`, `src/features/<name>/{api,components,pages,types}`,
  `src/shared/{components,hooks,utils,constants,styles}`, `src/types/generated`.
- ESLint flat + Prettier + husky/lint-staged (pre-commit). ESLint ép: không `any`, `import type`, không import
  ruột feature khác, không `../../`.
- `.env.development` (→ Prism 127.0.0.1:4010) / `.env.production` / `.env.example`; `env.ts` kiểm tra thiếu biến.
- `mock/openapi.yaml` tạm + `npm run mock`, `npm run dev:mock`, `npm run gen:api` (openapi-typescript).
- Hạ tầng: axios `http` + `toApiError`, QueryClientProvider, router (`/`, `/portal/*` placeholder, 404).
- Feature `landing`: header (trạng thái máy chủ từ `/health`), hero có canvas vệt đèn sân đỗ + panel minh hoạ
  bài pushback, khối "Bắt đầu" biển vàng phóng to khi cuộn, 2 xe (F16D, F4D), ma trận 6 điều kiện môi trường,
  6 chế độ luyện tập, khu tải Launcher (version, dung lượng, SHA-256 có nút chép, yêu cầu máy), footer.
- Token giao diện ở `src/shared/styles/tokens.css`; quy tắc màu/chữ/chuyển động ghi ở AGENTS.md §8.

**Quyết định**

- Landing dùng CSS Modules, không dùng MUI → trang công khai nhẹ, toàn quyền về hình ảnh. Portal sẽ dùng MUI,
  theme map từ cùng token.
- TypeScript giữ 5.9 (chưa lên 6) vì `openapi-typescript` chưa hỗ trợ TS 6.
- Cài sẵn axios + React Query ở CB-2.1 (Landing cần gọi API); CB-2.2 chỉ bổ sung interceptor, cấu hình mặc định.
- Font self-host qua `@fontsource` (không phụ thuộc Google Fonts khi demo offline).

**Kiểm tra**: `npm run lint` sạch · `npm run build` qua · chạy với Prism, chụp màn hình 1440px và 390px không
cuộn ngang.

**Ảnh hưởng AGENTS.md**: tạo mới toàn bộ.

**Gợi ý cho người làm CB-2.2**: thêm interceptor vào `src/api/client.ts` (đừng tạo instance mới); feature
`auth` theo khuôn `features/landing`; khai báo route portal trong `src/app/router.tsx` thay cho placeholder,
nên `lazy` để Landing không phải tải code Portal.

---

## Mẫu mục nhật ký

```md
### YYYY-MM-DD · <TASK-ID> · <tên ngắn>

**Đã làm**: …
**Quyết định**: … (vì sao chọn cách này)
**Kiểm tra**: lint/build, chạy với mock/backend nào
**Ảnh hưởng AGENTS.md**: không / mục §… đã sửa
**Gợi ý cho người làm tiếp**: …
```
