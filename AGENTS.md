# AGENTS.md — Quy tắc & kiến trúc AGVS-Web

> File này dành cho **AI Agent (Claude Code, Cursor, Copilot, Codex…) và thành viên nhóm**. Đọc HẾT trước khi viết
> dòng code đầu tiên. Đi kèm với [`PROGRESS.md`](./PROGRESS.md) (tiến độ + quyết định gần nhất).

## 0. Quy trình bắt buộc cho Agent

1. Đọc `AGENTS.md` (file này) → đọc `PROGRESS.md` (mục "Đang mở" + 3 mục nhật ký gần nhất).
2. Làm task theo đúng ID trên GitHub Project (ví dụ `CB-2.2`, `1.6`). Không làm lan sang task khác.
3. Trước khi báo xong: `npm run lint` · `npm run build` đều sạch, chạy thử với mock (`npm run dev:mock`).
4. **Cập nhật `PROGRESS.md`**: thêm 1 mục nhật ký lên ĐẦU phần Nhật ký, sửa bảng trạng thái.
5. Nếu task làm thay đổi quy ước/kiến trúc/thư viện/token giao diện → **sửa luôn file này trong cùng commit**
   và ghi "Ảnh hưởng AGENTS.md: …" trong nhật ký. Không để 2 file lệch nhau.
6. Không tự ý đổi hợp đồng API. Thấy thiếu field/endpoint → ghi vào `PROGRESS.md` mục "Cần chốt với Backend".

## 1. Bối cảnh

AGVS (Airport Ground Vehicle Simulation System) — phần mềm mô phỏng đào tạo vận hành phương tiện mặt đất sân bay,
2 xe: **BLISS-FOX F16D** (xe kéo đẩy tàu bay dùng towbar) và **BLISS-FOX F4D** (xe đầu kéo). Gồm 5 sản phẩm:
Unity client · Launcher (Tauri) · **Web (repo này)** · Backend ASP.NET Core · CSDL PostgreSQL + MongoDB.

Repo này có 2 phần:

| Phần                   | Đường dẫn   | Ai dùng                                   | Trạng thái  |
| ---------------------- | ----------- | ----------------------------------------- | ----------- |
| Landing (công khai)    | `/`         | Trainee + khách: giới thiệu, tải Launcher | Có (CB-2.1) |
| Portal (cần đăng nhập) | `/portal/*` | Admin, Training Manager, Instructor       | Từ CB-2.2   |

Trainee **không** vào Portal (bị từ chối ở bước đăng nhập — task 1.6). Trainee chỉ dùng Launcher + Unity.

## 2. Công nghệ

| Mảng          | Dùng                                                                         | Ghi chú                                                          |
| ------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Build         | Vite 8, TypeScript 5.9 `strict` + `noUncheckedIndexedAccess`                 | Node ≥ 22 (`.nvmrc`)                                             |
| UI            | React 19                                                                     |                                                                  |
| Router        | React Router 8 (`createBrowserRouter`)                                       | import từ `react-router`, `RouterProvider` từ `react-router/dom` |
| Server state  | TanStack Query 5                                                             | Mọi GET đi qua `useQuery`, không `useEffect + fetch`             |
| HTTP          | axios — instance duy nhất `src/api/client.ts`                                | CB-2.2 thêm interceptor token/refresh                            |
| Kiểu API      | `openapi-typescript` → `src/types/generated/api.ts`                          | KHÔNG sửa tay file generated                                     |
| Mock API      | Prism (`@stoplight/prism-cli`) cổng 4010                                     |                                                                  |
| Style Landing | CSS Modules + token CSS (`src/shared/styles/tokens.css`)                     |                                                                  |
| Style Portal  | MUI (thêm ở CB-2.3), theme đọc từ cùng token                                 | Chưa cài                                                         |
| Form          | react-hook-form + zod (thêm ở CB-2.3)                                        | Chưa cài                                                         |
| Font          | Be Vietnam Pro (chữ), JetBrains Mono (dữ liệu) — self-host qua `@fontsource` | Không dùng Google Fonts CDN                                      |
| Chất lượng    | ESLint 10 (flat), Prettier 3, husky + lint-staged                            | pre-commit tự chạy eslint --fix + prettier                       |

Thêm thư viện mới: phải có lý do, ghi vào bảng trên + nhật ký PROGRESS. Ưu tiên thứ đã có.

## 3. Lệnh

```bash
npm install          # lần đầu (tự cài husky hook)
npm run dev:mock     # Prism mock :4010 + Vite :5173 cùng lúc  ← dùng hằng ngày
npm run dev          # chỉ Vite (khi đã có backend thật)
npm run mock         # chỉ Prism
npm run gen:api      # sinh lại type từ mock/openapi.yaml
npm run lint         # phải 0 warning
npm run build        # tsc -b + vite build
npm run format       # prettier toàn repo
```

Biến môi trường: `.env.development` (mock), `.env.production`. Muốn trỏ backend thật trên máy mình → tạo
`.env.development.local` (không commit). Biến mới: khai báo type ở `src/vite-env.d.ts` + `.env.example`, đọc
qua `src/shared/constants/env.ts`. **Không đặt secret vào biến `VITE_*`** (bị bundle ra trình duyệt).

## 4. Cấu trúc thư mục

```
src/
├─ app/                    # khởi động app: router.tsx (khai báo route), providers.tsx (QueryClient…)
├─ api/                    # hạ tầng HTTP dùng chung: client.ts (axios, toApiError)
├─ features/<name>/        # MỖI tính năng một thư mục, tự chứa
│  ├─ api/                 #   hàm gọi API + hook React Query của feature (<name>Api.ts)
│  ├─ components/          #   component chỉ feature này dùng (+ .module.css cạnh bên)
│  ├─ pages/               #   component gắn vào route
│  ├─ types/               #   type riêng feature (alias từ Schema<'...'>)
│  └─ index.ts             #   PUBLIC API — chỉ export những gì nơi khác được dùng
├─ shared/
│  ├─ components/          # component dùng ≥ 2 feature
│  ├─ hooks/               # hook chung (usePrefersReducedMotion, useScrollProgress…)
│  ├─ utils/               # hàm thuần (format ngày/số vi-VN…)
│  ├─ constants/           # env.ts, routes.ts
│  └─ styles/              # tokens.css (design token), global.css
├─ types/
│  ├─ generated/api.ts     # SINH TỰ ĐỘNG từ OpenAPI — cấm sửa tay
│  └─ api.ts               # helper Schema<'TenSchema'>
└─ main.tsx
mock/openapi.yaml          # spec TẠM cho Prism đến khi Backend chốt (task 0.3)
```

Tên feature dự kiến: `landing`, `auth`, `users`, `vehicles`, `scenarios`, `scoring-params`, `exercises`,
`assignments`, `results`, `releases`. Dùng kebab-case.

## 5. Quy tắc phụ thuộc (ESLint đang ép)

```
app ──▶ features ──▶ shared · api · types
                ╳ features khác (chỉ qua "@/features/<name>" = index.ts)
shared ──╳──▶ features      (shared KHÔNG được biết feature nào tồn tại)
```

- Ngoài feature: dùng alias `@/…`. Cấm `../../`.
- Trong cùng feature: dùng đường dẫn tương đối (`../api/landingApi`).
- Cấm import `@/features/x/components/...` từ nơi khác — export qua `features/x/index.ts`.
- Component dùng cho ≥ 2 feature mới chuyển lên `shared/components`. Đừng đưa lên sớm.

## 6. Quy ước code

- Component: function + **named export** (`export function VehicleTable`), file `PascalCase.tsx`, CSS Module
  `PascalCase.module.css` cạnh bên. Hook `useXxx.ts` camelCase. Không default export (trừ khi lib bắt buộc).
- Không `any` (ESLint báo lỗi). Type API lấy từ `Schema<'...'>`, không tự viết lại interface trùng backend.
- Import type dùng `import type` (ESLint tự sửa).
- Không hardcode: chuỗi route → `ROUTES`, URL API → `env`, màu/khoảng cách → token CSS.
- Code ngắn gọn. **Comment tiếng Việt ở chỗ dễ sai / có lý do không hiển nhiên**, không comment điều hiển nhiên.
- Định danh (biến, hàm, file) tiếng Anh; nội dung hiển thị cho người dùng tiếng Việt (MR-5 sẽ thêm i18n).
- Ngày giờ, số: dùng `shared/utils/format.ts` (vi-VN), không tự `toLocaleString` rải rác.

## 7. Gọi API

- Hàm gọi API đặt ở `features/<name>/api/<name>Api.ts`, dùng `http` từ `@/api/client`. Component không gọi axios.
- queryKey: `[feature, resource, ...params]`, gom trong object `<name>Keys` cùng file.
- Lỗi chuẩn backend: `{ code, message, details[] }` → đọc bằng `toApiError(error)`; hiển thị thông báo theo
  `code` (AUTH_INVALID, VALIDATION_FAILED, NOT_FOUND…), không hiển thị message kỹ thuật thô.
- Phân trang chuẩn: `?page=&pageSize=&sort=&q=` → `{ items, total, page, pageSize }`.
- Đổi spec: sửa `mock/openapi.yaml` (hoặc thay bằng bản chính thức của Backend) → `npm run gen:api` → sửa chỗ
  TypeScript báo lỗi. Prism trả đúng `example` trong spec (`--dynamic=false`) để màn hình ổn định khi demo.

## 8. Phong cách giao diện

**Ý tưởng chung:** sân đỗ tàu bay ban đêm. Nền tối mặt đường, điểm nhấn là **màu biển báo vàng** và **màu đèn sân
bay**. Mọi màu nhấn đều phải mang nghĩa giống ngoài sân bay thật.

| Token                 | Giá trị               | Dùng cho                                            |
| --------------------- | --------------------- | --------------------------------------------------- |
| `--c-tarmac`          | `#090c11`             | nền trang                                           |
| `--c-tarmac-raised`   | `#10151c`             | panel, thẻ, vùng nổi                                |
| `--c-tarmac-line`     | 10% trắng             | đường kẻ, viền                                      |
| `--c-text` / `-muted` | `#e9edf2` / `#8b95a5` | chữ chính / chữ phụ                                 |
| `--c-sign-yellow`     | `#ffc72c`             | **chỉ** hành động chính (CTA), focus ring, biển báo |
| `--c-light-green`     | `#2ee59d`             | trạng thái OK / đang chạy / hoàn thành              |
| `--c-light-blue`      | `#4c7dff`             | thông tin, liên kết phụ                             |
| `--c-light-red`       | `#ff4d4f`             | lỗi, vi phạm, nguy hiểm                             |

- Mỗi màn hình **tối đa 1 nút vàng** (hành động chính). Nút phụ: viền mảnh, nền trong suốt.
- Biển báo (`features/landing/components/Signs.tsx`): `LocationSign` (đen-viền vàng = "đang ở đâu"),
  `SignArrow` + nền vàng chữ đen = biển chỉ hướng "đi hướng nào" (xem `GetStartedSign`). Chỉ dùng khi có nghĩa
  vị trí/hướng, không làm nhãn trang trí.
  Khi Portal cần dùng → chuyển `Signs` lên `shared/components`.
- Chữ: Be Vietnam Pro cho mọi thứ (đủ dấu tiếng Việt). JetBrains Mono **chỉ** cho dữ liệu: version, mã, SHA-256,
  toạ độ, số đo. Không viết HOA toàn bộ nhãn; dùng sentence case.
- Thang chữ & khoảng cách: dùng biến `--fs-*`, `--sp-*` (lưới 4px). Bo góc theo cấp `--r-sm/md/lg`.
- Chuyển động: chỉ 1 khoảnh khắc lớn mỗi trang (landing: vệt đèn hero + biển vàng phóng to khi cuộn). Không
  fade-in từng section. Luôn tôn trọng `prefers-reduced-motion` (`usePrefersReducedMotion`). Canvas phải dừng
  khi khuất màn hình.
- Responsive: breakpoint 600 / 860 / 960px, không có cuộn ngang ở 360px. Lề ngang `--gutter`.
- Truy cập: focus ring vàng có sẵn trong `global.css`; ảnh/SVG trang trí `aria-hidden`; trạng thái không chỉ
  báo bằng màu (kèm chữ).
- Giọng văn: câu ngắn, động từ rõ, nói theo góc nhìn người dùng ("Tải Launcher", không "Submit"). Lỗi phải nói
  chuyện gì xảy ra + làm gì tiếp, không xin lỗi chung chung.
- **Portal (CB-2.3):** dùng MUI dark theme, map palette từ bảng token trên (primary = sign-yellow, success =
  light-green, error = light-red, info = light-blue, background = tarmac). Bảng dữ liệu ưu tiên dễ đọc hơn
  hiệu ứng — không dùng canvas/hiệu ứng nền trong Portal.

## 9. Git

- Nhánh: `feature/<TASK-ID>-mo-ta-ngan` (vd `feature/CB-2.2-api-auth`). PR vào `main`, cần 1 người review.
- Commit: `<type>(<TASK-ID>): mô tả` — type ∈ feat, fix, refactor, style, docs, chore, test.
  Ví dụ: `feat(1.7): import Excel người dùng`.
- Pre-commit tự chạy lint-staged. Không `--no-verify`.
- Repo ép LF (`.gitattributes`). Trên Windows nên đặt `git config core.autocrlf false`.

## 10. Checklist trước khi báo xong

- [ ] `npm run lint` 0 lỗi 0 warning · `npm run build` qua
- [ ] Chạy với mock: màn hình có đủ trạng thái đang tải / rỗng / lỗi / có dữ liệu
- [ ] Không có màu/chuỗi route/URL hardcode
- [ ] Thử ở 390px và 1440px
- [ ] Đã cập nhật `PROGRESS.md` (và `AGENTS.md` nếu đổi quy ước)
