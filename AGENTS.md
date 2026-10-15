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
| Style Landing | CSS Modules + token CSS (`src/shared/styles/tokens.css`)                     | Không dùng Tailwind/shadcn: hiệu ứng tự viết, token đã đủ        |
| Cuộn mượt     | Lenis (`features/landing/hooks/smoothScroll.ts`, 1 instance)                 | Chỉ landing; khoá cuộn qua `lockScroll/unlockScroll(key)`        |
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
│  ├─ hooks/               #   hook/tiện ích riêng feature (landing: smoothScroll, introContext…)
│  ├─ pages/               #   component gắn vào route
│  ├─ types/               #   type riêng feature (alias từ Schema<'...'>)
│  └─ index.ts             #   PUBLIC API — chỉ export những gì nơi khác được dùng
├─ shared/
│  ├─ components/          # component dùng ≥ 2 feature
│  ├─ hooks/               # hook chung (usePrefersReducedMotion, useInView…)
│  ├─ utils/               # hàm thuần (format ngày/số vi-VN…)
│  ├─ constants/           # env.ts, routes.ts, media.ts (đường dẫn ảnh/video)
│  └─ styles/              # tokens.css (design token), global.css
├─ types/
│  ├─ generated/api.ts     # SINH TỰ ĐỘNG từ OpenAPI — cấm sửa tay
│  └─ api.ts               # helper Schema<'TenSchema'>
└─ main.tsx
public/media/              # ảnh & video tĩnh — quy ước + nguồn/giấy phép: public/media/README.md
├─ images/<khu-vực>/       #   .jpg/.webp/.png (gồm poster của video)
└─ videos/<khu-vực>/       #   .mp4 không tiếng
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

**Ý tưởng chung:** "studio sáng" — nền gần trắng, thẻ **mực đen** (`--c-ink`) làm điểm nặng, **một** màu nhấn
cam cháy (`--c-accent`). Hero là video thật cảnh đẩy lùi tàu bay (`HeroScene`): ban ngày mặc định, nút `DayNightToggle` chuyển sang video
ban đêm. Chữ hero luôn trắng trên lớp tối; chỉ phát video đang xem, dừng khi hero khuất màn hình.
Navbar là viên kính "liquid glass" cố định ở đầu trang — hiệu ứng kính **chỉ** dùng cho navbar và công tắc
Ngày/Đêm, không rải sang thẻ/section khác.

| Token                                  | Giá trị                           | Dùng cho                                              |
| -------------------------------------- | --------------------------------- | ----------------------------------------------------- |
| `--c-bg` / `--c-fg`                    | `#ffffff` / `#111111`             | nền trang / chữ chính                                 |
| `--c-ink`                              | `#0a0a0a`                         | thẻ đen, nút chính, overlay, footer                   |
| `--c-surface` / `--c-surface-2`        | `#f1f0ee` / `#e3e2df`             | nền nhạt, nút phụ, thẻ phụ                            |
| `--c-line`                             | `#e6e5e2`                         | đường kẻ mảnh                                         |
| `--c-muted`                            | `#8d8d8d`                         | chữ phụ (hoặc rgba của `--c-fg`)                      |
| `--c-accent` (+ `-from` / `-to`)       | `#b15f2c` (`#cf8047` / `#97501f`) | logo, focus ring, điểm nhấn nhỏ — không tô mảng lớn   |
| `--c-ok` / `--c-error` / `--c-info`    | xanh lá / đỏ / xanh dương         | trạng thái (máy chủ, lỗi…), luôn kèm chữ              |
| `--c-light-green` / `-blue` / `-amber` | màu đèn sân bay                   | CHỈ trong minh hoạ mô phỏng trên nền đen (RoutePanel) |

- Kích thước tính bằng **rem**. Landing bật lưới co giãn (`useAdaptiveGrid` → `html[data-adaptive]`): cỡ chữ gốc
  = 16px tại 1920 / 1440 / 1024 / 360px, co theo vw ở giữa, phóng to thêm trên 1920px. Portal không bật.
- Breakpoint: 640 (sm) / 768 (md) / 1024 (lg). Khung nội dung: class global `.shell` (max `--shell` = 88rem).
- Bo góc: `--r-pill`, thẻ `--r-card` (2rem), thẻ nhỏ `--r-card-sm`, control `--r-control`.
- Thành phần dựng sẵn ở `features/landing/components`: `PillButton` (dark / light / outline, mũi tên right /
  up-right / down), `Eyebrow`, `Reveal` / `LineReveal` / `WordReveal`, `Icons`, `DayNightToggle`. Kiểu chữ section
  `composes` từ `Section.module.css`. Mỗi màn hình chỉ 1 hành động chính dạng nút có mũi tên.
- Chữ: Be Vietnam Pro cho mọi thứ (Onest của bản mẫu không có bộ dấu tiếng Việt). JetBrains Mono **chỉ** cho dữ
  liệu: version, mã, SHA-256, số đo. Nhãn meta nhỏ (≤ 0.75rem) được viết HOA + giãn chữ; còn lại sentence case.
- Chuyển động: màn hình chờ đếm 000→100 rồi trượt lên; hero/header chỉ chạy sau đó (`useIntroReady`). Các khối hiện
  dần một lần khi cuộn tới (`Reveal`), hover kiểu lò xo bằng `--ease-hover` và chỉ trong `@media (hover: hover)`.
  Không dựa vào `transitionend` để đổi state (dùng hẹn giờ). Luôn tôn trọng `prefers-reduced-motion` (bỏ màn hình
  chờ, tắt Lenis). Navbar cố định nên link `#id` cuộn chừa 4rem (`scrollToId` trong `smoothScroll.ts`).
- Truy cập: link "Bỏ qua, tới nội dung chính"; focus ring cam trong `global.css`; ảnh/SVG trang trí `aria-hidden`;
  số đếm động có kèm số cuối cho trình đọc màn hình; trạng thái không chỉ báo bằng màu.
- Không cuộn ngang ở 360px. Thử ở 390px và 1440px.
- Giọng văn: câu ngắn, động từ rõ, nói theo góc nhìn người dùng ("Tải Launcher", không "Submit"). Lỗi phải nói
  chuyện gì xảy ra + làm gì tiếp, không xin lỗi chung chung.
- **Portal (CB-2.3):** MUI light theme map từ token trên (primary = ink, secondary = accent, success = ok, error =
  error, info = info, background = bg/surface, bo góc theo `--r-*`). Bảng dữ liệu ưu tiên dễ đọc hơn hiệu ứng —
  không dùng canvas, màn hình chờ hay Lenis trong Portal.

## 9. Git

Repo: `https://github.com/Cao-Thanh-Duy/AGVS-Web` (private). Người duy nhất được merge vào `main`: **Cao Thành Duy**.

### 9.1 Nhánh

- `main` = bản đã duyệt. **Không ai push thẳng lên `main`** (kể cả AI Agent). `main` chỉ thay đổi qua PR do
  Cao Thành Duy merge.
- Mỗi task một nhánh, tách từ `main` mới nhất: `feature/<TASK-ID>-mo-ta-ngan` (vd `feature/CB-2.2-api-auth`).
  Sửa lỗi gấp: `fix/<TASK-ID>-mo-ta-ngan`. Tên nhánh không dấu, kebab-case.
- Task chưa merge thì commit tiếp vào chính nhánh của task đó, không mở nhánh mới cho cùng task.

### 9.2 Commit

- Định dạng: `<type>(<TASK-ID>): mô tả` — type ∈ feat, fix, refactor, style, docs, chore, test.
  Ví dụ: `feat(1.7): import Excel người dùng`. Mô tả tiếng Việt, ngắn, nói việc đã làm.
- **Tác giả commit là thành viên nhóm, dùng tài khoản GitHub của chính mình** (để GitHub hiện đúng avatar).
  Đặt trong repo: `git config user.name "<Tên>"` + `git config user.email "<id>+<username>@users.noreply.github.com"`
  (hoặc email đã xác minh trên GitHub). AI Agent làm hộ thì commit dưới tên người đang giao việc, không dùng tên
  AI làm tác giả.
- Pre-commit tự chạy lint-staged (eslint --fix + prettier). Không `--no-verify`.
- Repo ép LF (`.gitattributes`). Trên Windows đặt `git config core.autocrlf false`.

### 9.3 Push

- Chỉ push nhánh của mình: `git push -u origin feature/<TASK-ID>-...`. Hook `.husky/pre-push` **chặn push lên
  `main`** và chạy `npm run lint` + `npm run typecheck`; lỗi thì sửa rồi push lại, không bỏ qua hook.
- Không `push --force` lên nhánh đã có người khác dùng/review. Cần dọn lịch sử nhánh của riêng mình thì dùng
  `--force-with-lease`.
- Trước khi push: `npm run build` qua, đã cập nhật `PROGRESS.md` (checklist §10).
- Không commit/push file bí mật: `.env.*.local`, token, mật khẩu. `.env.development` / `.env.production` chỉ chứa
  URL công khai.

### 9.4 Pull Request & merge

- Push xong → mở PR từ nhánh task vào `main`. Tiêu đề PR = dòng commit chính; mô tả ghi: đã làm gì, cách kiểm tra,
  ảnh chụp màn hình nếu đổi giao diện, "Ảnh hưởng AGENTS.md".
- **Chỉ Cao Thành Duy merge PR vào `main`.** Người khác (và AI Agent) chỉ tạo PR, trả lời review, sửa theo góp ý.
- Merge kiểu squash để `main` mỗi task một commit. Merge xong xoá nhánh task trên GitHub.
- `main` thay đổi khi nhánh mình chưa merge → cập nhật bằng `git pull --rebase origin main` (hoặc merge `main` vào
  nhánh), xử lý xung đột ở nhánh mình, không xử lý trên `main`.
- Nên bật Branch protection cho `main` trên GitHub (Settings → Branches): bắt buộc PR, không cho push thẳng,
  chỉ Cao Thành Duy được merge — hook ở máy chỉ là lớp chặn thứ nhất.

## 10. Checklist trước khi báo xong

- [ ] `npm run lint` 0 lỗi 0 warning · `npm run build` qua
- [ ] Chạy với mock: màn hình có đủ trạng thái đang tải / rỗng / lỗi / có dữ liệu
- [ ] Không có màu/chuỗi route/URL hardcode
- [ ] Thử ở 390px và 1440px
- [ ] Đã cập nhật `PROGRESS.md` (và `AGENTS.md` nếu đổi quy ước)
