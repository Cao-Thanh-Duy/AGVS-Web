# 01_PROJECT_RULES.md — Quy tắc & kiến trúc AGVS-Web

> File này dành cho **AI Agent (Claude Code, Cursor, Copilot, Codex…) và thành viên nhóm**. Đọc HẾT trước khi viết
> dòng code đầu tiên. Đi kèm với [`03_PROGRESS.md`](./03_PROGRESS.md) (tiến độ + quyết định gần nhất).

## 0. Quy trình bắt buộc cho Agent

1. Đọc HẾT thư mục `Agent-Rules/` theo thứ tự 00 → 03 (file này là 01) → trong `03_PROGRESS.md` đọc kỹ (mục "Đang mở" + 3 mục nhật ký gần nhất).
2. Làm task theo đúng ID trên GitHub Project (ví dụ `CB-2.2`, `1.6`). Không làm lan sang task khác.
3. Trước khi báo xong: `npm run lint` · `npm run build` đều sạch, chạy thử với mock (`npm run dev:mock`).
4. **Cập nhật `03_PROGRESS.md`**: thêm 1 mục nhật ký lên ĐẦU phần Nhật ký, sửa bảng trạng thái.
5. Nếu task làm thay đổi quy ước/kiến trúc/thư viện/token giao diện → **sửa luôn file quy tắc liên quan trong `Agent-Rules/` trong cùng commit**
   và ghi "Ảnh hưởng Agent-Rules: …" trong nhật ký. Không để 2 file lệch nhau.
6. Không tự ý đổi hợp đồng API. Thấy thiếu field/endpoint → ghi vào `03_PROGRESS.md` mục "Cần chốt với Backend".

## 1. Bối cảnh

AGVS (Airport Ground Vehicle Simulation System) — phần mềm mô phỏng đào tạo vận hành phương tiện mặt đất sân bay,
2 xe: **BLISS-FOX F16D** (xe kéo đẩy tàu bay dùng towbar) và **BLISS-FOX F4D** (xe đầu kéo). Gồm 5 sản phẩm:
Unity client · Launcher (Tauri) · **Web (repo này)** · Backend ASP.NET Core · CSDL PostgreSQL (không MongoDB).
Nguồn nghiệp vụ: **baseline v7.0** chốt với GVHD 07/11/2026 — phiếu đăng ký v7.0, SRS v7.0, SDD v7.0, Use case v7.0 (49 UC), ERD v7.0
(bản sao PDF + text + sơ đồ: `AGVS-Backend/docs/reports`, `AGVS-Backend/docs/diagrams`; bản gốc `AGVS_Material/Materials/Report_Main`);
hợp đồng API chuẩn: **`AGVS-Backend/docs/api/openapi.yaml`** (contract.6).
Trạng thái bài tập trên Portal: Draft, Pending, Ready, Published, Returned, Retired; W-07 có Publish/Withdraw cho Training Manager.

Repo này có 2 phần:

| Phần                   | Đường dẫn   | Ai dùng                                   | Trạng thái  |
| ---------------------- | ----------- | ----------------------------------------- | ----------- |
| Landing (công khai)    | `/`         | Trainee + khách: giới thiệu, tải Launcher | Có (CB-2.1) |
| Portal (cần đăng nhập) | `/portal/*` | Admin, Training Manager, Instructor       | Từ CB-2.2   |

Trainee **không** vào Portal (bị từ chối ở bước đăng nhập — task 1.6). Trainee chỉ dùng Launcher + Unity.

## 2. Công nghệ

| Mảng          | Dùng                                                                            | Ghi chú                                                                                                                                                                                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Build         | Vite 8, TypeScript 5.9 `strict` + `noUncheckedIndexedAccess`                    | Node ≥ 22 (`.nvmrc`)                                                                                                                                                                                                                                                                       |
| UI            | React 19                                                                        |                                                                                                                                                                                                                                                                                            |
| Router        | React Router 8 (`createBrowserRouter`)                                          | import từ `react-router`, `RouterProvider` từ `react-router/dom`                                                                                                                                                                                                                           |
| Server state  | TanStack Query 5                                                                | Mọi GET đi qua `useQuery`, không `useEffect + fetch`                                                                                                                                                                                                                                       |
| HTTP          | axios — instance duy nhất `src/api/client.ts`                                   | Gắn Bearer, refresh 1 lần khi 401 (xem §7 Xác thực)                                                                                                                                                                                                                                        |
| Kiểu API      | `openapi-typescript` → `src/types/generated/api.ts`                             | KHÔNG sửa tay file generated                                                                                                                                                                                                                                                               |
| Mock API      | Prism (`@stoplight/prism-cli`) cổng 4010                                        |                                                                                                                                                                                                                                                                                            |
| Style Landing | CSS Modules + token CSS (`src/shared/styles/tokens.css`)                        | Landing giữ CSS Modules: hiệu ứng tự viết, token đã đủ                                                                                                                                                                                                                                     |
| Cuộn mượt     | Lenis (`features/landing/hooks/smoothScroll.ts`, 1 instance)                    | Chỉ landing; khoá cuộn qua `lockScroll/unlockScroll(key)`                                                                                                                                                                                                                                  |
| 3D            | three 0.177 + @react-three/fiber 9 + @react-three/drei 10 (MIT)                 | Khung xe xoay (landing `VehicleStage`, `VehicleModelStage`) vẽ bằng **một** bộ vẽ WebGL dùng chung qua `shared/three/GLView` — không thêm `<Canvas>` mới cho khung xem; riêng khung soạn `ModelViewer` có `<Canvas>` của nó; chunk lazy; model GLB Draco, giải nén `public/draco/` tự host |
| Style Portal  | **Tailwind CSS v4 + shadcn/ui** (Radix, lucide-react), giống AGVS_Launcher      | Có từ WEB-01; chỉ nạp ở chunk Portal, xem §8                                                                                                                                                                                                                                               |
| Form          | react-hook-form + zod (`@hookform/resolvers`)                                   | Field bọc bằng `shared/components/FormField`                                                                                                                                                                                                                                               |
| Ô chọn        | `@radix-ui/react-select` qua `components/ui/native-select` (API như `<select>`) | Có từ WEB-UI 14/12; ghim `@radix-ui/react-dismissable-layer` một bản (overrides) để Esc không đóng hộp thoại                                                                                                                                                                               |
| Ô ngày        | `components/ui/date-input` (`DateInput`, `@radix-ui/react-popover`)             | Có từ WEB-UI 14/12; không dùng `<input type="date">` (hiện theo ngôn ngữ trình duyệt). Giá trị "yyyy-mm-dd", hiện dd/mm/yyyy; ghim `@radix-ui/react-focus-scope` một bản                                                                                                                   |
| Toast / Tabs  | sonner (`components/ui/sonner`), `@radix-ui/react-tabs` (`components/ui/tabs`)  | Có từ WEB-04; toast MSG-09 gọi `toast.success(...)`, `<Toaster>` gắn ở `PortalRoot`                                                                                                                                                                                                        |
| Font          | Be Vietnam Pro (chữ), JetBrains Mono (dữ liệu) — self-host qua `@fontsource`    | Không dùng Google Fonts CDN                                                                                                                                                                                                                                                                |
| Chất lượng    | ESLint 10 (flat), Prettier 3, husky + lint-staged                               | pre-commit tự chạy eslint --fix + prettier                                                                                                                                                                                                                                                 |

Thêm thư viện mới: phải có lý do, ghi vào bảng trên + nhật ký PROGRESS. Ưu tiên thứ đã có.

## 3. Lệnh

```bash
npm install          # lần đầu (tự cài husky hook)
npm run dev:mock     # Prism mock :4010 + Vite :5173 (mode mock: proxy /api/v1 → Prism)  ← dùng khi Backend tắt
npm run dev          # Vite, proxy /api → Backend thật http://localhost:5000 (đăng nhập thật, cookie agvs_rt)
npm run mock         # chỉ Prism
npm run gen:api      # sinh lại type từ ../AGVS-Backend/docs/api/openapi.yaml (clone AGVS-Backend cạnh repo này)
npm run lint         # phải 0 warning
npm run build        # tsc -b + vite build
npm run format       # prettier toàn repo
```

Biến môi trường: `VITE_API_URL=/api/v1` ở mọi mode (`.env.development`, `.env.mock`, `.env.production`) — API luôn cùng
tên miền với Web, Vite proxy chọn đích. Đổi đích proxy trên máy mình: `API_PROXY_TARGET` / `MOCK_PROXY_TARGET` trong
`.env.development.local` (không commit; chỉ `vite.config.ts` đọc, không vào bundle). `VITE_SITE_URL` (tuỳ chọn): địa chỉ landing page khi Portal chạy ở tên miền riêng (`agvs-portal.hisoft.vn`, Duy 26/11) — `build-web.sh` của Backend đặt từ `SITE_DOMAIN`, trống = cùng tên miền; chỗ nào từ Portal dẫn về landing dùng `siteHref()` (`shared/constants/routes.ts`) với thẻ `<a href>`, không `<Link>`; landing không có lối vào Portal. Biến mới: khai báo type ở `src/vite-env.d.ts` + `.env.example`, đọc
qua `src/shared/constants/env.ts`. **Không đặt secret vào biến `VITE_*`** (bị bundle ra trình duyệt).

## 4. Cấu trúc thư mục

```
src/
├─ app/                    # khởi động app: router.tsx (khai báo route), providers.tsx (QueryClient…)
├─ api/                    # hạ tầng HTTP dùng chung: client.ts (axios, token trong bộ nhớ, refresh, toApiError)
├─ components/ui/          # primitive shadcn/ui (button, input, table, dialog…) — chỉ Portal dùng; file tên thường như shadcn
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
│  ├─ utils/cn.ts          # ghép class Tailwind (shadcn)
│  └─ styles/              # tokens.css (design token), global.css, portal.css (Tailwind — chỉ chunk Portal)
├─ types/
│  ├─ generated/api.ts     # SINH TỰ ĐỘNG từ OpenAPI — cấm sửa tay
│  └─ api.ts               # helper Schema<'TenSchema'>
└─ main.tsx
public/media/              # ảnh & video tĩnh — quy ước + nguồn/giấy phép: public/media/README.md
├─ images/<khu-vực>/       #   .jpg/.webp/.png (gồm poster của video)
└─ videos/<khu-vực>/       #   .mp4 không tiếng
```

Feature đã có: `landing`, `auth` (đăng nhập, phiên, `RequireAuth`), `portal` (khung Portal: layout, menu theo vai
trò `navigation.ts`, route con trong `PortalApp` — màn hình đã làm khai báo trong `PAGES`), `vehicles` (W-04, P-08; 2 tab cạnh tiêu đề như Unity S-02 theo `type.group`: Xe · Thiết bị kéo đẩy — `?group=equipment`; trang tên "Xe và thiết bị". Câu cho người dùng gọi "xe" / "thiết bị" theo nhóm (`GROUP_NOUNS`, `nounOf`), không dùng "phương tiện" — Duy 15/12; nút thêm và ô Loại theo tab đang mở. **Phương tiện có sẵn** (`modelSource = BUILT_IN`, 5 cái) chỉ sửa chữ; **phương tiện tự thêm** (`UPLOADED`, contract.54, hội đồng 12/12 điểm 2) tạo bằng `CreateVehicleDialog` rồi soạn ở route con `/portal/vehicles/:id` (`VehicleEditorPage` → `VehicleEditor`: thanh công cụ trên, cây bộ phận 3 cấp · model 3D · thuộc tính; hai chế độ Bộ phận / Hoạt động — WEB-EDITOR-UI 15/12. Nút của thanh là mảng `Tool`, phím tắt lấy từ chính mảng đó (`useShortcuts`); công cụ mới thêm vào mảng, không tự nghe phím. Trượt, Xoay kéo trên model bằng `MotionGizmo`; hướng, tâm luôn theo hệ của xe. Mọi sửa đổi bản nháp đi qua `useActionDraft.edit*` để hoàn tác được): bấm mảnh trên model để gán, gán / xếp cây hiện ngay rồi lưu (`useTogglePiece`, `useMoveComponents` tính từ bộ nhớ đệm, chỉ tải lại sau lần lưu cuối — đừng tính từ props, bấm nhanh sẽ mất lần bấm), phần chữ bấm Lưu. Chế độ Hoạt động: cột trái là `ActionOutline` (chỉ hoạt động, gom theo bộ phận theo thứ tự cây, bộ phận chưa có hoạt động gập ở cuối), không dùng cây bộ phận — Hoàng 19/12. Tab Hoạt động của bộ phận (giai đoạn 2b): `Timeline` xếp bước và thời gian, `ActionEditor` là thuộc tính của bước / chuyển động đang mở (bước nối tiếp, chuyển động trong bước chạy cùng lúc, lưu trọn một lần kèm `rowVersion`), mẫu ở `utils/actionTemplates` (chỉ cho model cũ; model theo quy ước P_<mã> thì hoạt động nháp do nút **Lấy cấu trúc từ model** ở hộp Model sinh — `POST /vehicles/{id}/structure/extract`, contract.58; chấm ở Tìm hiểu xe (`AnchorMarker` trong `ModelViewer`, contract.63, Duy 18/12): bộ phận đang chọn và đang hiện cho học viên có chấm trắng; chưa đặt thì tính đúng công thức Unity `CustomVehicleAssembler` (SurfacePoint / Outward, nhóm thì mỗi bộ phận con đang hiện một chấm) — đổi một bên thì đổi bên kia; kéo chỉ nhận điểm tia chuột chạm đầu tiên là mảnh của bộ phận hoặc bộ phận con, ra ngoài thì giữ điểm cuối; chấm bị che thì mờ, không kéo; thả ra lưu `PUT …/anchor`, nút Về chỗ tự động; hộp Thêm rộng `lg:max-w-5xl` hai cột; 5 xe / thiết bị có sẵn đặt chấm ở chính màn soạn `/portal/vehicles/:id` (`BuiltInEditor`: cùng bố cục cây bộ phận · model · thuộc tính, cây chỉ đọc `ComponentTree readOnly` (có con mắt hiện / ẩn), model qua `ViewerPane path`, khung bộ phận là `ComponentPanel builtIn` — sửa chữ, hiện cho học viên, chấm, mục Hoạt động chỉ xem (`BuiltInDemos`: tên hoạt động + các bước đúng như màn Tìm hiểu, đọc `demos` của `explore-parts.json` do Unity xuất — Duy 21/12); không xoá / gán mảnh / khu vực / hoạt động; W-04 chỉ xem kết quả (`VehicleInfoView`, `ComponentsTab readOnly`), mọi xe / thiết bị cùng một nút **Quản lý** mở màn Quản lý — hai phần `ManageTabs`: Thông tin (`?tab=info`, `VehicleInfoForm`) và Bộ phận (màn soạn); `managePath` ở `utils/managePath` (Duy 18/12); cây bộ phận xếp theo thứ tự danh sách bộ phận của Unity (ngoài xe rồi cabin, theo thứ tự hiện — `ZONE_RANK`; bảng W-04 có số), màn Quản lý cùng thanh công cụ / tab cột trái với màn soạn xe tự thêm, không đánh số — Duy 19/12, hai cột kéo giãn, mảnh 3D của bộ phận liệt kê ở `ComponentPanel` (bấm để nhìn), Hiện cho học viên là `components/ui/switch` + `shared/components/InfoTip` (giải thích khi rê chuột); W-08 chọn xe thì hiện `VehicleBrief` (ảnh 3D, thông số, tóm tắt) — contract.64, Duy 18/12: thống nhất giao diện chấm, chỉ ở phần chỉnh sửa): model + chấm mặc định do Unity xuất (`public/media/models/explore`, `MEDIA.explore`; công cụ AGVS ▸ Portal ▸ Xuất model 5 xe có sẵn cho Web, nén bằng gltf-transform dedup / resize **1024** / webp / draco — không gộp lưới, giữ tên node), khớp bộ phận theo `highlightKey` = Id bộ phận Unity; bộ phận cabin kéo xuyên vách (`AnchorTarget.inside`); đổi cảnh Tìm hiểu ở Unity thì xuất lại cả GLB và `explore-parts.json`; hộp Thêm xe / thiết bị đọc thử file ngay khi chọn (`useInspectModel`, `POST /vehicles/models/inspect`, contract.62) và hiện cấu trúc ở `ModelInspectionView`, model có lỗi thì không tạo được, tạo xong tự lấy cấu trúc (Duy 18/12); tải model theo quy ước thì hộp Model tự dùng bản đó (xe chưa đang dùng) và tự lấy cấu trúc, bấm Dùng bản này cũng tự lấy — Duy 17/12; khung bộ phận có ô **Hiện cho học viên** (= trạng thái bộ phận, contract.61, Duy 18/12: bộ phận lấy từ model ẩn sẵn; ẩn thì không bắt vị trí / chức năng, bật con thì máy chủ bật cả cha; cây có con mắt cạnh tên; ẩn do cha tính bằng `hiddenBy` ở `utils/componentTree`, cùng luật Backend `ShownComponents`); bộ phận lấy từ model theo quy ước (mã có trong `model.parts`) không gán mảnh tay — `piecesFromModel` ẩn Chọn mảnh, khoá Gán mảnh, vì lấy cấu trúc lại sẽ ghi đè; chọn bộ phận nhóm thì tô và phóng tới mảnh của mọi bộ phận con (`withDescendants`); bộ phận nhóm (không mảnh riêng, có con — `isGroup`, Hoàng 19/12) không có chấm, không nhắc vị trí / chức năng — học viên tương tác với bộ phận con — Duy 18/12 và ô Cho học viên xem thao tác = bật / ngừng dùng mọi hoạt động của bộ phận (chỉ hiện khi bộ phận đang hiện); model theo quy ước (`model.parts` có) thì Web không soạn chuyển động — `clipModel` ở `VehicleEditor` ẩn công cụ soạn, `ActionList` chỉ liệt kê tên các bước + Ngừng dùng / Xoá, không phát hoạt cảnh, không nút Chạy thử (Duy 17/12, 21/12: hoạt cảnh Web lỗi / thiếu, xem trong bản mô phỏng), model cũ vẫn soạn tay; hộp Model có mục tải bộ dựng model Blender `ModelKitGuide`, file ở `public/kit` chép từ `_handoff/bo-dung-model` — sửa bộ thì chép lại). Danh sách W-04 có bộ lọc trạng thái Tất cả / Đang dùng / Ngừng dùng / Bản nháp (`?status=`, kèm số lượng; Duy 18/12). Thùng rác (contract.59, `?view=trash`): chỉ xe / thiết bị tự thêm đang ngừng dùng có nút Xoá (vào thùng rác, giữ dữ liệu); khôi phục vẫn ngừng dùng; Xoá vĩnh viễn trong thùng rác xoá hẳn cả file 3D (contract.60). Kiểu **Trạng thái** (STATE) là chuyển động mặc định: bấm bộ phận trên model hoặc chọn trong ô Bộ phận (`stateParts`: bộ phận có clip trạng thái, khoá = `highlightKey`), thanh 0 – 100 % xem ngay trên model; thời gian = cả clip, mức đi đều từ mức trước đó của bộ phận trong hoạt động (không làm mềm thêm — độ êm nằm trong clip). Thanh công cụ: Trạng thái, Quay bánh, Đèn; Xoay, Trượt, Rung, Animation vào menu **Nâng cao**; kiểu `selectable = false` (Tô sáng, Nhãn chữ) không chọn được nhưng dữ liệu cũ vẫn phát; ô nhập của chuyển động sinh từ `ActionType.params` (`MotionFields`) — thêm kiểu chuyển động bằng dữ liệu thì form tự có, chỉ trục / tâm xoay có ô riêng (chọn hướng, mép của mảnh, bấm điểm trên model). Chạy thử ngay trên khung 3D: `PlaybackClock` (đồng hồ ngoài React, thanh `PlaybackBar` đọc bằng `useSyncExternalStore`) + `ModelAnimator` (tính lại tư thế từ tư thế gốc mỗi khung nên tua được). Thanh chạy thử đánh dấu khung khoá của clip (`ModelAnimator.keyframes`, cùng luật thời gian với `apply`; `ModelPlayback` gắn vào đồng hồ bằng `clock.setKeyframes`). Luật thời gian / tư thế chép theo Unity `MotionMath`, `PartDemoPlayer`, `BeaconFlash`: trục, tâm theo hệ của xe (GLB) ở tư thế gốc, góc / khoảng so với tư thế gốc, trượt theo hướng đã xoay, hết bước thì mảnh về chỗ cũ trong `RESTORE_SEC` — đổi một bên thì đổi cả bên kia. Mảnh con của mảnh đã chọn bị bỏ khỏi chuyển động (`topPieces`, không thì xoay gấp đôi). Chuyển động trỏ tới mảnh / animation mà model đang dùng không có thì báo "Thiếu trong model", "Còn thiếu" mở thẳng chỗ hỏng. `ModelViewer` (chunk lười) lấy tên mảnh theo chỉ số node trong GLB vì three.js đổi ký tự trong `object.name`. Lỗi Backend của phần này đã viết cho người dùng nên hiện nguyên `details[]` (`authoringErrors`); thiết bị chưa có model 3D thì ảnh tách nền `equipmentStill`; export
`useVehicles` (= `useDrivableVehicles`, chỉ xe `drivable`) cho bộ lọc màn khác — màn mới cần chọn xe dùng hook này, không lấy cả thiết bị), `scenarios` (W-05 danh sách + Xem / Ngừng dùng; route con `/portal/scenarios/:id` = trang kịch bản **chỉ xem** cùng bố cục trình soạn bài W-08 — Duy 25/11: kịch bản do đội phát triển dựng sẵn, Portal không sửa; Hoàng 25/11: bỏ sơ đồ node; hàng số liệu, 3 tab Thông tin (ô chỉ đọc, tốc độ & hoàn thành, thực thể tham gia, nút Tham chiếu giáo trình) · Các bước (kèm sự cố gài ở bước, sự cố) · Chấm điểm, Xem trước bên phải; nội dung ở `components/ScenarioSections`), `users` (W-03, P-06, P-07, đổi vai trò, mật khẩu tạm; tên đăng nhập dạng `AGVS.CT-Duy` — P-06 nhập họ tên thì hiện tên tự tạo từ `GET /users/username-suggestion` (chờ 350 ms sau lần gõ cuối), bấm Sửa để gõ tay; P-07 để trống cột userName thì Backend tự tạo, xem trước đánh dấu "tự tạo"; tên giữ chữ hoa, đăng nhập không phân biệt hoa thường), `simulation-settings` (W-06: thời tiết, quy tắc chấm điểm, điểm trừ theo kịch bản (tab `penalties`, contract.20: `PUT /scenarios/{id}/rule-penalties`; W-08 lấy `ruleOptions[].penalty` làm điểm trừ mặc định), giới hạn tốc độ), `exercises` (W-07 danh sách + Publish/Withdraw/Retire, W-08 soạn bài (tab Thông tin + sơ đồ giai đoạn), W-09 hàng chờ duyệt `/portal/reviews`, P-10 xem xét ở `/portal/reviews/:versionId` (`ExerciseReviewPage`: cùng bố cục trình soạn bài, chỉ xem đúng phiên bản chờ duyệt, có sơ đồ giai đoạn, xem trước, tham chiếu giáo trình; `ReviewActions` trên đầu: thay đổi so với bản trước, Trả lại (lý do ≥ 10 ký tự), Duyệt — Duy 27/11); route con `/portal/exercises/new`, `/:id/edit` (bài chỉ đọc cũng mở ở đây, nút Xem; `/:id` cũ chuyển sang `/:id/edit` — không có trang xem riêng); tham chiếu giáo trình ở P-10 dùng chung `ReferencePanel` như W-08 (khung tiêu đề `border-brand`, câu trích `bg-mark`); W-08 tab Thông tin có nút Tham chiếu giáo trình cạnh ô Quy trình tham chiếu mở `ReferencePanel` (đè lên vùng nội dung Portal, chừa thanh bên; cây Bài tập → Giai đoạn → Bước / Quy tắc dựng bằng `utils/referenceTree`, chỉ mục cụ thể của giáo trình — bỏ chương, nguồn khác; thanh chia kéo được, nhớ ở `agvs.ref.treeWidth`)), `courses` (W-17 Khoá học `/portal/courses`, contract.53, hội đồng 12/12: danh sách thẻ khoá; Training Manager tạo / sửa (`CourseDialog`) / kết thúc / mở lại, giảng viên chỉ xem; route con `/portal/courses/:id` = báo cáo tổng kết khoá — 4 ô số (`Stat` của portal) + bảng từng lớp, giảng viên chỉ thấy lớp mình; Khoá chung (mã CHUNG) không đổi mã), `classes` (W-10 lớp — lọc theo khoá `?course=`, thẻ ghi mã khoá; P-11 bắt buộc chọn khoá đang mở; W-11 có chip khoá mở báo cáo khoá; P-11, W-11 chi tiết lớp: 3 tab Học viên · Bài đã giao (`?tab=assignments`; bấm bài giao xem kết quả từng học viên kèm người giao, nhận xét, người nhận xét — Duy 28/11) · Tiến độ (`?tab=progress`, contract.51: học viên × bài giao, đã làm / đạt, tự luyện ngoài lớp; bấm ô mở W-13 — hội đồng 12/12), P-12 có tuỳ chọn số lần làm / cách tính điểm / cho làm trễ — `SCORING_METHODS`, Duy 28/11; route con `/portal/classes/:id`), `results` (W-12 kết quả + xuất file: mặc định hiện cả bài giao qua lớp lẫn lượt tự luyện ngoài lớp (Học quy trình, Luyện tập), ô Lớp có thêm "Chỉ bài giao qua lớp" / "Tự luyện (ngoài lớp)" (`source=CLASS|SELF`), bấm dòng mở phiên gần nhất `lastSessionId`; W-13 chi tiết phiên + nhận xét: đường chạy vẽ trên bản đồ của đúng cảnh bài (`MEDIA.apronMaps`: mỗi cảnh một ảnh có tàu bay / dolly đặt sẵn, `apron-maps.json` ghi vùng phủ + điểm xuất phát; `utils/apronMaps.pickApronMap` chọn theo mã kịch bản giai đoạn đầu, một mã nhiều cảnh thì lấy cảnh có điểm xuất phát gần đầu đường chạy) — **không sửa toạ độ tay**: đổi sân đỗ / thêm bài thì chạy `tools/apron-maps` (Unity tự nhận diện cảnh, vùng phủ, điểm xuất phát; cảnh mà bản mô phỏng dời tàu bay lúc vào bài thì công cụ đặt tàu bay đúng chỗ đó trước khi chụp) rồi `node tools/apron-maps/build.mjs`; bản đồ kéo để di chuyển, nút + / − / về khung và Ctrl + lăn chuột để phóng, mở đầu ở 80 % khung vừa khít; chú thích ký hiệu dưới bản đồ; khối tổng hợp W-12 là 4 ô số + 2 thẻ thanh ngang (tỉ lệ đạt theo bài cao nhất trước, lỗi hay gặp), dài thì Xem tất cả, `LessonPreview` của bài bên phải, bấm lỗi ở dòng thời gian thì đánh dấu trên bản đồ; route con `/portal/results/sessions/:id`; ô nhận xét W-13 chỉ hiện khi `SessionDetail.canComment` — phiên bài giao và người xem là người giao bài đó, Duy 27/11), `manuals` (trang Giáo trình `/portal/manuals` cho Training Manager: các bản giáo trình (lần ban hành, số kịch bản theo bản đó, xe dùng bản đó — cột Dùng cho + nút Gán xe, contract.67), tải PDF lên — xem trước, chọn xe dùng giáo trình (`VehiclePicker`, bắt buộc ít nhất một — Duy 20/12) rồi xác nhận; trang giáo trình vẽ bằng **pdf.js** (`pdfjs-dist`, Apache-2.0, chunk worker riêng, `utils/pdf.ts`) thay ảnh trang — Duy 27/11: không tạo ảnh; tham chiếu giáo trình dùng chung: `ReferencePanel`, `ManualPageViewer`, `buildReferenceTree` (chế độ `scenario`: nút đầu là mục của kịch bản, một giai đoạn), API `useVersionReferences`, `useManual`, `useScenarioLessonVersion` — kịch bản tra qua bài học LEARN cùng mã vì API tra theo phiên bản bài; exercises và scenarios cùng dùng, tránh import vòng giữa hai feature), `audit` (W-14 nhật ký hệ thống, xuất CSV; chỉ Admin), `releases` (W-15 bản phát hành: tải lên multipart, thu hồi; nút Thùng rác ở đầu trang kèm số bản, trong thùng rác có nút về Lịch sử phát hành (`?view=trash`, contract.57) — bản không còn phát hành Xoá vào thùng rác, từ thùng rác Khôi phục hoặc Xoá vĩnh viễn (xoá file trên máy chủ); chỉ Admin).
Dự kiến thêm: `exercises`,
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
- Mã kịch bản hiển thị cho người dùng qua `scenarioDisplayCode` (`shared/utils/scenarioCode.ts`): F16D `Pushback-07`, F4D `Tractor-07` như bản mô phỏng (Duy 29/11); mã Backend `S07-F16D-…` chỉ dùng làm khoá.

## 7. Gọi API

- Hàm gọi API đặt ở `features/<name>/api/<name>Api.ts`, dùng `http` từ `@/api/client`. Component không gọi axios.
- queryKey: `[feature, resource, ...params]`, gom trong object `<name>Keys` cùng file.
- Lỗi chuẩn backend: `{ code, message, details[] }` → đọc bằng `toApiError(error)`; hiển thị thông báo theo
  `code` (AUTH_INVALID, VALIDATION_FAILED, NOT_FOUND…), không hiển thị message kỹ thuật thô.
- Phân trang chuẩn: `?page=&pageSize=&sort=&q=` → `{ items, total, page, pageSize }`.
- **Hợp đồng chuẩn** là `AGVS-Backend/docs/api/openapi.yaml`: Prism mock và `npm run gen:api` đọc file này; Web không
  tự sửa spec — thiếu field/endpoint thì ghi vào `03_PROGRESS.md` "Cần chốt với Backend". Prism trả đúng `example`
  (`--dynamic=false`) để màn hình ổn định khi demo. Enum dạng `UPPER_SNAKE` (vai trò `ADMIN`, `TRAINING_MANAGER`,
  `INSTRUCTOR`, `TRAINEE`).

### Xác thực Portal (SRS v7.0 §3.2, BR-01, BR-02, BR-05)

- `POST /auth/login { username, password, client: "portal" }`: chỉ ADMIN, TRAINING_MANAGER, INSTRUCTOR; TRAINEE nhận
  403 `AUTH_ROLE_NOT_ALLOWED` (MSG-30). Lỗi khác: `AUTH_INVALID`, `AUTH_ACCOUNT_LOCKED` (details `lockedUntil`, khoá
  15 phút sau 5 lần sai — đếm chung với Launcher), `AUTH_ACCOUNT_DISABLED`, `RATE_LIMITED`.
- **Access token chỉ giữ trong bộ nhớ** (không `localStorage` / `sessionStorage`); hết 15 phút → interceptor gọi
  `POST /auth/refresh` **không body**. **Refresh token nằm trong cookie `agvs_rt`** (HttpOnly, Secure, SameSite=Strict,
  Path=/api/v1/auth) do Backend đặt — JS không đọc được; axios cần `withCredentials: true` cho nhóm `/auth`.
- Web và API **cùng tên miền** (API dưới `/api`): dev dùng Vite proxy `/api` → `http://localhost:5000`, production
  reverse proxy. Phiên tối đa 8 giờ, quá hạn → 401 → về `/login` (MSG-21).
- `user.mustChangePassword` → bắt đổi mật khẩu trước (`PUT /me/password`, trả token mới cho phiên hiện tại). Quên mật
  khẩu: không có tự khôi phục — Admin cấp mật khẩu tạm (W-03).
- Phân quyền route theo vai trò (Table 7 SRS); UI chỉ ẩn / hiện, Backend mới là nơi kiểm quyền (BR-12).
- **Cài đặt (WEB-01):** `src/api/client.ts` giữ access token trong biến module; `refreshSession()` gộp mọi lời gọi
  refresh đồng thời thành MỘT request (refresh token xoay vòng — gửi trùng bị coi là đánh cắp, Backend thu hồi mọi
  phiên). Feature `auth`: `AuthProvider` khôi phục phiên bằng refresh khi tải trang; `RequireAuth roles={…}` chặn route;
  lỗi đăng nhập ánh xạ theo `code` ở `features/auth/utils/authErrors.ts`. P-13 là trang `ProfilePage` `/portal/profile` (WEB-PROFILE, Duy 27/11: trang riêng thay hộp thoại; mở từ thanh bên Hồ sơ,
  menu tài khoản; "Đổi mật khẩu" mở `/portal/profile#doi-mat-khau`); `mustChangePassword` thì `PortalLayout` chuyển mọi màn về trang này tới khi đổi xong (MSG-20). Màn hình Portal mới: thêm mục vào
  `features/portal/navigation.ts` (nguồn vai trò cho cả menu và guard) rồi thay `ComingSoonPage` trong `PortalApp`.

## 8. Phong cách giao diện

**Landing (WEB-LANDING-V2, Duy 20/11):** nền gần đen, chữ trắng, **một** màu nhấn **vàng an toàn** (như sọc cảnh báo trên xe).
Token `--lp-*` trong `tokens.css`, chỉ bật khi `LandingPage` gắn `html[data-landing]` (trong phạm vi đó `--c-bg` / `--c-fg` /
`--c-accent` cũng đổi theo để body, focus ring, ::selection tối). Hero: tiêu đề + khung **3D** (`VehicleStage`: model Unity GLB,
xoay chậm, kéo để xoay, vòng sáng vàng dưới gầm, đổi F16D / F4D; texture 2048 có lọc dị hướng, độ nét tới 2×); ảnh chụp trong Unity làm poster lúc chờ, màn < 768px chỉ tải 3D khi
bấm, WebGL lỗi thì giữ ảnh. Ảnh / clip trên landing **chụp, quay trong bản mô phỏng Unity** (Duy 22/11), không dùng ảnh đội xe thật hay
footage ngoài: mục Phương tiện 2 xe tách nền có nút chọn góc (F16D 4 góc, F4D 2 góc), trôi nhẹ theo cuộn; mục Điều kiện mỗi thẻ một clip
lặp quay trên cùng tuyến (`MEDIA.conditions`, chỉ phát khi thẻ hiện trên màn hình, giảm chuyển động thì ảnh tĩnh). Mục Cảnh quay (`Showcase`) xếp dọc F16D rồi F4D (không còn nút chọn xe, WEB-LANDING-V4), mỗi xe 3 clip kéo đẩy / chở hàng
1920 × 1080 quay 2560 × 1440 rồi thu nhỏ (không răng cưa), chỉ tải clip đang chọn khi khung hiện trên màn hình, hết clip tự sang cảnh kế. Đầu trang có clip nền ghép từ các cảnh quay (`MEDIA.hero`, mờ sau tiêu đề, chỉ màn ≥ 768 px); 4 thẻ
Hoạt động có ảnh render trong Unity không HUD, không nhãn chấm điểm, dưới 4 thẻ là đoạn phim lặp (`MEDIA.activities.reel`, chỉ phát khi hiện trên màn hình — WEB-LANDING-V5); logo đầu trang trắng, 2,25rem; Hỏi đáp (`Faq`, thẻ details gốc; cấu hình máy là bảng Tối thiểu / Khuyến nghị chép từ trang Hướng dẫn của Launcher — sửa ở Launcher thì sửa cả đây). Đã bỏ mục Giảng viên và dải số liệu (WEB-LANDING-V4). Điều hướng 6 mục, đủ từ
1200 px (nhỏ hơn dùng nút menu). Mọi đường dẫn
media đi qua `MEDIA` — tự gắn `?v=<mã băm nội dung>` (`vite.config.ts` `__MEDIA_HASHES__`) để Cloudflare không giữ file cũ trùng tên. Mục Tải về không hiện
SHA-256 (Launcher tự kiểm gói khi cập nhật). Chữ
phụ dùng `--lp-muted` (8:1), `--lp-subtle` chỉ trang trí. Dữ liệu 2 xe ở `features/landing/vehicles.ts` (theo baseline v7.0: 19 kịch bản, 10 bài
luyện tập).

**Portal** giữ ý tưởng "studio sáng" — nền gần trắng, thẻ **mực đen** (`--c-ink`), **một** màu nhấn cam cháy (`--c-accent`).

**Khung Portal v2 (WEB-PORTAL-V2, Duy 23/11, thiết kế ở Artifact "AGVS Portal — thiết kế lại"):**

- Thanh bên ngà `--p-side`, thu gọn / mở rộng (nhớ trên máy, khoá `agvs.portal.sidebarCollapsed`); mỗi nhóm tính năng một
  tiêu đề chữ hoa, mọi màn luôn hiện (WEB-SIDEBAR, Duy 25/11); màn đang mở là viên `bg-sidebar-item` có bóng, biểu tượng trong
  vòng mực; Duyệt bài tập có số bài chờ (`Dashboard.pendingReviewCount`, chỉ Training Manager); thu gọn chỉ còn biểu tượng, nhóm
  ngăn bằng vạch mảnh. Dưới cùng Hồ sơ (trang P-13 `/portal/profile`, kèm họ tên, sáng khi đang mở) + Trang giới thiệu (mở landing ở tab mới, tab Portal giữ nguyên — Portal và landing khác tên miền) + Đăng xuất (hỏi xác nhận). Màn < lg dùng ngăn kéo.
- Thanh trên: tìm màn hình (chỉ trong menu được phép — chưa có API tìm kiếm chung), tab các màn của nhóm đang mở, việc chính
  theo vai trò (Admin: Phát hành bản mới → `/portal/releases?upload=1`; TM / Instructor: Soạn bài mới), nút sáng / tối,
  menu tài khoản (hồ sơ, đổi mật khẩu, giao diện, đăng xuất).
- **Sáng / tối**: token `--p-*` trong `portal.css` dưới `html.portal` và `html.portal[data-theme=dark]`
  (`PortalThemeProvider`, khoá `agvs.portal.theme`); theme shadcn map từ `--p-*`. Thêm màu Portal mới thì khai báo cả hai
  bộ. Chữ trạng thái đạt / lỗi / thông tin dùng `--p-ok`, `--p-error`, `--p-info` (đủ 4,5:1 trên nền nhạt của nhãn), không dùng `--c-ok/error/info` của landing (QA 03/12). Biểu đồ dùng `--p-c1..4` (4 màu phân loại đã kiểm mù màu, luôn kèm chữ / số), không màu cứng. Thẻ / bảng bo `rounded-3xl`.
- **W-08 bước 2 là node map** (`StageCanvas`, `shared/hooks/useCanvasView`, `shared/utils/stageLayout`, `shared/components/FloatingPanel`): mỗi giai đoạn một cụm node (tiêu đề,
  4 viên tóm tắt, thẻ kịch bản, thẻ điều kiện hoàn thành) nối bằng nét vuông góc bo góc; bố cục Ngang / Dọc. Kéo bằng chuột
  giữa hoặc chuột trái trên nền trống, Ctrl + lăn chuột phóng to / thu nhỏ quanh con trỏ (25 – 200 %), lăn thường để cuộn.
  Node là `<button data-canvas-node>` (bàn phím vẫn dùng được); bấm node mở bảng chỉnh bên phải. Số đo bố cục ở `stageLayout.ts`, không viết tay trong component.
  Tên vùng này trên giao diện: **sơ đồ giai đoạn**. Bấm viên bước / sự cố / thời tiết mở bảng chỉnh và cuộn tới nhóm đó (id
  `stage-<i>-sec-<nhóm>`, cuộn vùng `[data-panel-body]`, không dùng `scrollIntoView` vì nó cuộn ngầm cả khung). Bảng chỉnh là
  `FloatingPanel`: kéo di chuyển, kéo mọi cạnh / góc đổi cỡ (rộng 320 – 960 px, cao 220 px – khung), thu gọn, phóng to. Nút
  Toàn màn hình phủ sơ đồ lên cả cửa sổ (+ Fullscreen API), Esc để thoát; thanh `fullscreenBar` (tên bài, bố cục, Lưu / Nộp) do
  trang soạn bài truyền vào.
- **W-08 bố cục A (WEB-EDITOR-A, Duy 24/11)**: chỉ 2 tab Thông tin · Sơ đồ giai đoạn. Môi trường (thời gian, ngưỡng đạt, tốc độ tối đa,
  thời điểm trong ngày) sửa tại chỗ ở hàng số liệu trên đầu (`EditorHeader`: `NumberStat`, `TimeOfDayStat`). Bảng chỉnh giai đoạn có 3 tab
  Thiết lập (`StageCard compact`) · Quy tắc (`StageRules`: mỗi quy tắc một dòng loại lỗi / mức độ / điểm trừ, mũi tên bung chi tiết) ·
  Hoàn thành (`StageCompletion`); viên "N quy tắc chấm" và thẻ điều kiện mở đúng tab. Chip "N vấn đề" (`IssuesChip`) thay bước Xem lại:
  gom lỗi Portal (tính lại liên tục) + vấn đề Backend báo khi kiểm tra; bấm một vấn đề tới đúng chỗ (`locateField` đổi đường dẫn field
  → tab Thông tin / ô số liệu / giai đoạn + tab + dòng quy tắc). Lỗi đỏ ở từng ô chỉ hiện sau Nộp duyệt hoặc khi bấm vấn đề.
- **Liền mạch giữa các giai đoạn** (GĐ3, contract.35): `utils/continuity` chép đúng thuật toán + câu chữ của Backend `StageContinuity` (trạng thái từ `Scenario.stateVariants`), W-08 tính lại ngay khi đổi giai đoạn / cách làm. Chỉ cảnh báo, không chặn lưu / nộp: chip `ContinuityChip` ("N chỗ chưa liền mạch", cả khi chỉ xem / duyệt) cạnh `IssuesChip`, nét nối trên sơ đồ tô vàng nét đứt + nút cảnh báo giữa nét (bấm mở điều kiện bắt đầu của giai đoạn sau). Ô "Cách làm" (`ExerciseStageInput.branch`) ở nhóm Điều kiện bắt đầu chỉ hiện với kịch bản nhiều nhánh, trống = mô phỏng tự chọn, gợi ý nhánh khớp nhất. Đổi luật so ở Backend thì sửa cả `utils/continuity`. Hộp Thêm giai đoạn đề xuất kịch bản nối tiếp giai đoạn cuối (`utils/suggestions`, dùng chính `checkContinuity` — không viết luật so riêng). W-13 (GĐ4, contract.36): bảng Điểm từng giai đoạn có cột "Cách vào" khi phiên có từ 2 giai đoạn — `entry` AUTO_TRANSITION là nhãn "Chuyển cảnh" (bản mô phỏng đặt lại xe, không trừ điểm), CONTINUED "Nối tiếp".
- **Thời gian ước tính** (WEB-TIME, contract.40): thời gian giai đoạn = `Scenario.estimatedMinutes`, hiện ở tiêu đề giai đoạn trên sơ đồ; "Thời gian cả bài" ≥ tổng (`estimatedTotal`, cùng luật Backend), tự nâng khi thêm giai đoạn lúc đang soạn. W-13 (contract.41): tổng thời gian = `endedAt − startedAt` so với `timeLimitMin`, từng giai đoạn `durationSec` (không tính tạm dừng) so với `estimatedMinutes`; Đang tập có cột "Đã làm" (`elapsedSec`).
- **Điểm bài tập** (WEB-SCORE-NOTE, contract.43 / .44): có lỗi Nguy hiểm ở bất kỳ giai đoạn nào thì cả bài 0 điểm; còn lại trung bình mọi giai đoạn của phiên bản bài, giai đoạn chưa làm tính 0. W-13 ô Điểm ghi cách ra điểm (`utils/scoreNote`, chỉ ghi khi khớp số máy chủ — phiên chấm luật cũ không có ghi chú), bảng Điểm từng giai đoạn thêm dòng "Chưa làm · 0" từ `plannedStages` và nhãn "Lỗi Nguy hiểm" ở giai đoạn dính lỗi.
- **Trọng số chấm điểm** (WEB-WEIGHTS, hội đồng 12/12, contract.52): W-06 đặt hệ số nhóm lỗi (`groups`) và khoảng trọng số giai đoạn (`stageWeight`); W-08 chọn `stages[i].weight` trong khoảng (`stageWeightRange`), mức độ quy tắc tính từ điểm trừ thật `weightedPenalty` (`utils/draft`, cùng công thức Backend `WeightMath.Weighted`); W-13 cột Trọng số, `scoreNote` tính trung bình có trọng số. Đổi công thức ở Backend thì sửa cả `weightedPenalty` và `scoreNote`.
- **Mức độ lỗi 5 mức** (WEB-SEVERITY, contract.21): không có ô chọn mức — nhãn suy từ điểm trừ bằng `severityOf` (export từ
  `simulation-settings`, cùng thang Backend `SeverityScale`): 0–5 Nhẹ, 6–10 Nặng, 11–30 Rất nặng, ≥ 31 Nghiêm trọng, Nguy hiểm (cờ critical) đánh rớt.
  Nhãn dùng chung `SEVERITY_LABELS` của `simulation-settings`. `FormField` là lưới `content-start` để ô cạnh ô có gợi ý không bị giãn lệch.
- **Hoạt cảnh xem trước kịch bản** (WEB-PREVIEW): `shared/components/LessonPreview` chiếu dữ liệu xuất từ `LessonPreviewLibrary` của Unity
  (`MEDIA.previews`, `tools/lesson-previews/ExportLessonPreviews.cs`); không vẽ hoạt cảnh bằng tay trên Web — Unity đổi thì xuất lại.
- **Thành phần nền dạng viên**: nút `rounded-full`, ô nhập / chọn `rounded-xl` (textarea `rounded-2xl`), tab Radix là rãnh xám
  với viên mực đang chọn. Bộ lọc ít lựa chọn (trạng thái, xe) dùng `shared/components/FilterPills`, không dùng `<select>`; bộ lọc
  của bảng đặt trong thẻ bảng qua `DataTable toolbar`. W-09 là danh sách hàng chờ, bấm Xem xét mở P-10 màn riêng; màn hai cột: W-04
  (thẻ xe có ảnh cảnh quay Unity). W-10 là lưới thẻ lớp, W-11 có viên mực mã lớp (chép / tạo mã mới).
- W-02 Training Manager / Instructor (`StaffDashboard`): ô số liệu `GET /dashboard`, phiên gần đây, Chờ duyệt (TM) hoặc Bài
  tập của tôi (Instructor), Phương tiện, Đang tập ngay (`/sessions/in-progress`, làm mới 30 giây). Ô / tiêu đề thẻ dùng chung ở
  `portal/components/DashboardParts.tsx`.

Token chung (Landing + Portal sáng):

**Hai logo** (`shared/components/BrandLogos.tsx`, Duy 17/11): `SimulationLogo` — logo AGVS của hệ thống và bản mô phỏng (SVG một
màu theo `currentColor`, cỡ 1em; từ `AGVS_Material/AGVS_Image/Logo/04_AGVS_Icon_Black_OnLight`) cho navbar, menu, footer, màn
tải, Portal, trang đăng nhập Portal; favicon là bản `02_AGVS_Icon_OnNavy_Background`. `LauncherLogo` — logo riêng của AGVS
Launcher (`MEDIA.brand.launcher`, ảnh 256 px, cùng file với Launcher) chỉ đặt ở chỗ nói về Launcher (ghi chú đăng nhập ở hero,
thẻ các bước tải / đăng nhập / vào tập, khu tải Launcher). Không vẽ logo khác.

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
- Thành phần dựng sẵn ở `features/landing/components`: `PillButton` (accent / light / ghost, mũi tên right /
  up-right / down), `Reveal` / `LineReveal` / `WordReveal`, `Icons`, `VehicleStage`. Kiểu chữ section (eyebrow, title, lead)
  `composes` từ `Section.module.css`. Mỗi màn hình chỉ 1 hành động chính dạng nút vàng có mũi tên.
- Chữ: Be Vietnam Pro cho mọi thứ (Onest của bản mẫu không có bộ dấu tiếng Việt). JetBrains Mono **chỉ** cho dữ
  liệu: version, mã, SHA-256, số đo. Nhãn meta nhỏ (≤ 0.75rem) được viết HOA + giãn chữ; còn lại sentence case.
- Chuyển động: không còn màn hình chờ; các khối hiện dần một lần khi cuộn tới (`Reveal` — bọc ngoài, hiệu ứng hover đặt ở
  phần tử bên trong để hai `transform` không giành nhau), hover bằng `--ease-hover` và chỉ trong `@media (hover: hover)`.
  Nền chuyển động nhẹ (lưới, quầng sáng trôi, dải sọc cảnh báo + chữ chạy, mưa / sương / sao ở Điều kiện). Khung 3D dừng vẽ
  khi khuất màn hình. Không dựa vào `transitionend` để đổi state (dùng hẹn giờ). Luôn tôn trọng `prefers-reduced-motion`
  (tắt Lenis, tắt mọi animation lặp, 3D không tự xoay). Navbar cố định nên link `#id` cuộn chừa 4rem (`scrollToId`).
- Truy cập: link "Bỏ qua, tới nội dung chính"; focus ring theo `--c-accent` trong `global.css` (vàng trên landing, cam ở Portal); ảnh/SVG trang trí `aria-hidden`;
  số đếm động có kèm số cuối cho trình đọc màn hình; trạng thái không chỉ báo bằng màu.
- Không cuộn ngang ở 360px. Thử ở 390px và 1440px.
- Giọng văn: câu ngắn, động từ rõ, nói theo góc nhìn người dùng ("Tải Launcher", không "Submit"). Lỗi phải nói
  chuyện gì xảy ra + làm gì tiếp, không xin lỗi chung chung.
- **Portal (CB-2.3):** Tailwind v4 + shadcn/ui như AGVS_Launcher (component trong `src/components/ui/`, `cn`,
  `class-variance-authority`); biến theme của shadcn map từ token trên (primary = ink, accent = accent, success = ok,
  destructive = error, info = info, background = bg/surface, `--radius` theo `--r-*`). Chỉ nạp Tailwind trong
  route Portal để Landing không đổi. **Cài đặt (WEB-01):** `src/shared/styles/portal.css` (không preflight; reset tối
  thiểu chỉ dưới `html.portal`, class do `PortalRoot` gắn). Lệch tên so với shadcn gốc: `accent` của shadcn là màu nền
  hover (surface); **màu cam nhấn dùng `brand`** (`text-brand`, `bg-brand`); thêm `success`, `info`. Reset phần tử của
  `global.css` nằm trong `@layer reset` để class Tailwind thắng được; thứ tự layer khai báo đầu `portal.css`.
  Component dùng chung Portal: `shared/components/{DataTable,FormField,ConfirmDialog,MessageDialog,StateBox,ActiveStatusBadge}`,
  `components/ui/{textarea,native-select,tabs,sonner}`, `features/portal` có `PageHeader`. Lỗi API → câu báo:
  `shared/utils/apiErrors` (`describeApiError`, `fieldErrors` đặt lỗi `details[]` vào đúng ô của react-hook-form). Bảng dữ liệu ưu tiên dễ đọc hơn hiệu ứng — không dùng canvas, màn hình chờ hay
  Lenis trong Portal.

## 9. Git

Nhánh (`main` / `develop` / `feature`), commit, push, PR, phát hành: xem
**[`02_GIT_WORKFLOW.md`](./02_GIT_WORKFLOW.md)** — bắt buộc đọc.

## 10. Checklist trước khi báo xong

- [ ] Đang ở nhánh `feature/`/`fix/` tách từ `develop`; PR nhắm vào `develop` (không phải `main`)
- [ ] `npm run lint` 0 lỗi 0 warning · `npm run build` qua
- [ ] Chạy với mock: màn hình có đủ trạng thái đang tải / rỗng / lỗi / có dữ liệu
- [ ] Không có màu/chuỗi route/URL hardcode
- [ ] Thử ở 390px và 1440px
- [ ] Đã cập nhật `03_PROGRESS.md` (và `Agent-Rules/` nếu đổi quy ước)
