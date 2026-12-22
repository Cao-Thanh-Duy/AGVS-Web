# 03_PROGRESS.md — Tiến độ AGVS-Web

> Agent/thành viên: đọc mục **Đang mở** + 3 mục nhật ký mới nhất trước khi code. Xong việc thì thêm mục nhật ký
> MỚI LÊN ĐẦU (dùng mẫu cuối file) và cập nhật bảng trạng thái. Đổi quy ước → sửa file tương ứng trong `Agent-Rules/`.

## Trạng thái task Web

| Task   | Nội dung                                           | Trạng thái | Ghi chú                                                           |
| ------ | -------------------------------------------------- | ---------- | ----------------------------------------------------------------- |
| CB-2.1 | Khởi tạo, cấu trúc thư mục, tooling + Landing page | ✅ Xong    | 15/10                                                             |
| CB-2.2 | Lớp gọi API, xác thực, phân quyền route            | ✅ Xong    | WEB-01 #24 · 09/11                                                |
| CB-2.3 | Tailwind + shadcn/ui, layout, component dùng chung | ✅ Xong    | WEB-01 #24 · 09/11                                                |
| CB-2.4 | Trang CRUD mẫu (Vehicles)                          | ⏳ Chưa    |                                                                   |
| 1.6    | Đăng nhập + layout theo vai trò                    | ✅ Xong    | #24 khung, #25 W-01/W-02/P-13 · 11/11                             |
| 1.7    | Quản lý người dùng + import Excel                  | ✅ Xong    | W-03, P-06, P-07 ở WEB-03 #26 · 10/11                             |
| 1.9    | Bài tập: danh sách W-07, soạn bài W-08 (5 bước)    | ✅ Xong    | W-07/W-08 ở WEB-06 #29, W-09/P-10 + vòng đời ở WEB-07 #30 · 12/11 |
| 1.8    | Phương tiện, kịch bản, tham số chấm điểm           | ✅ Xong    | W-04, W-05 ở WEB-04 #27 · 10/11; W-06 ở WEB-05 #28 · 12/11        |

## Đang mở

### Hợp đồng API (task 0.3 — đã chốt, contract.4)

- [x] `GET /launcher/releases/latest` (công khai, schema `LauncherRelease` giữ như mock) và `GET /health` `{ status, version }`
      đã có ở Backend.
- [x] `npm run mock` + `npm run gen:api` đọc `../AGVS-Backend/docs/api/openapi.yaml` (contract.7), đã bỏ `mock/openapi.yaml`;
      Vite proxy `/api` → `http://localhost:5000` — WEB-01.
- [ ] W-08 (soạn bài): bước 1 chọn xe chỉ để lọc kịch bản, **không gửi** `vehicleId`; thời tiết chọn **ở từng stage**
      (`startWeatherPresetId` bắt buộc), không còn thời tiết mặc định của bài (SRS v6.5, contract.4).

### Cần chốt với Backend (WEB-PORTAL-V2)

- [ ] W-02 Admin: lượt đăng nhập theo ngày đang đếm bằng 14 lần `GET /audit-logs?action=LOGIN&pageSize=1` (lấy `total`).
      Nên có API thống kê (vd. `GET /dashboard/logins?days=14`), tách Launcher / Portal.
- [ ] W-02 Admin: số tài khoản theo vai trò đếm bằng 4 lần `GET /users?role=…&pageSize=1`; có thể gộp vào `Dashboard`.
- [ ] Thiết kế có ô "đăng nhập thất bại 24h", "phiên bản Simulator trên máy", "tình trạng dịch vụ" và chuông thông báo —
      hợp đồng chưa có dữ liệu nên chưa làm.
- [ ] W-02 TM / Instructor: thiết kế có biểu đồ "Lượt tập" theo ngày (tuần / tháng, % đạt) và số lượt tập theo xe; `Dashboard`
      chỉ có 10 phiên gần nhất nên chưa vẽ. Cần API kiểu `GET /dashboard/sessions?days=7` (đếm theo ngày, theo xe, số đạt).
- [x] W-08 "Thời lượng dự kiến" từng giai đoạn: có từ contract.40 (`Scenario.estimatedMinutes`, WEB-TIME 07/12). Còn "Chạy thử trong mô phỏng"; `ExerciseStageInput` chưa có field
      thời lượng, chạy thử là phiên TEST_RUN mở từ Launcher / Unity nên Web chưa có nút.

### Cần chốt với Backend (FIX-nhat-ky-chi-tiet)

- [x] `MANUAL_UPLOADED` đã vào enum `AuditAction` (contract.67), nhãn chuyển sang `ACTION_LABELS`.

### Cần chốt với Backend (WEB-04)

- [ ] W-05: SRS 3.4.3 có cột "số bài tập dựng trên kịch bản", `ScenarioSummary` chưa có field (vd. `exerciseCount`) → cột
      chưa làm. Hiện chỉ biết khi bấm Ngừng dùng (422 `IN_USE`, `details[field=count]`).
- [ ] P-08: SRS 3.4.2 muốn đánh dấu highlight key không có trong model 3D, nhưng hợp đồng không có danh sách mesh của
      model → Portal chỉ cảnh báo khi key mới / đổi (không kiểm được). Cần danh sách mesh (vd. trong `VehicleDetail`) nếu
      muốn đánh dấu từng dòng.
- [ ] P-09: vùng tốc độ lấy trần từ `GET /maps` (`speedZones` theo xe + vùng); Backend cũng kiểm. Nếu W-06 sửa giới hạn
      hệ thống thì `/maps` có đổi theo không — cần xác nhận cùng nguồn với `/speed-limits`.

### Việc kỹ thuật còn treo

- [ ] `.env.production` để `VITE_API_URL=/api/v1` (reverse proxy cùng tên miền chuyển `/api` → Backend) — chốt khi có domain.
- [x] W-02: ô số liệu, bài bị trả lại và phiên gần đây đã gọi `GET /dashboard` — WEB-10 (#33).
- [x] Cloudflare giữ ảnh cũ khi thay file trùng tên → đường dẫn media có `?v=<mã băm>` (WEB-SCENES, 22/11).
- [x] Landing có ảnh thật 2 xe + model 3D từ Unity; bỏ video hero / trailer Pexels (xe hãng khác) — WEB-LANDING-V2 (20/11).
      `tools/build-hero-trailers.mjs`, `tools/trailer/` không còn dùng (giữ lại để tham khảo).
- [x] Bundle Landing giữ ~460 KB: `/login` + `/portal/*` lazy (chunk `portal` + `auth`, CSS Portal ~22 KB riêng) — WEB-01.
- [ ] `npm audit` báo lỗ hổng ở dependency của Prism (chỉ devDependency, không vào bundle) — theo dõi, chưa xử lý.

## Nhật ký (mới nhất ở trên)

### 2026-12-22 · WEB-CHAY-THU-TAI-KHOAN · Chạy thử gửi kèm tài khoản đang mở Portal

**Đã làm** (Duy 22/12): đường dẫn `agvs-launcher://test-run` thêm `user=<id tài khoản>` để Launcher so với tài khoản đang đăng nhập, khác thì hỏi đăng xuất. Launcher bản cũ bỏ qua tham số này.
**Kiểm tra**: typecheck, lint sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-22 · WEB-BO-DONG-MANH-MODEL · Bỏ dòng nhắc "Mảnh lấy từ model" ở khung bộ phận

**Đã làm** (nhánh `fix/WEB-BO-DONG-MANH-MODEL`; Duy 22/12): khung bộ phận của model theo quy ước bỏ dòng "Mảnh lấy từ model. Muốn đổi thì sửa trong Blender rồi tải model lại."; nút Chọn mảnh vẫn ẩn như cũ.
**Kiểm tra**: typecheck, lint, build sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-21 · WEB-HOAT-DONG-XE-CO-SAN · Xe có sẵn liệt kê hoạt động đúng như Unity

**Đã làm** (nhánh `feature/WEB-HOAT-DONG-XE-CO-SAN`; Duy 21/12: tên các bước phải khớp các bước hiện trong Unity, tất cả xe): `explore-parts.json` mỗi bộ phận thêm `demos` (tên hoạt động + tên từng bước, bỏ hoạt động rỗng) đọc từ 5 cảnh Tìm hiểu của Unity — F16D 58, F4D 72, 2 cần kéo 11 / 11, dolly 0 (Unity `BuiltInVehicleExport` xuất thêm, menu chỉ ghi JSON). Màn Quản lý ▸ Bộ phận của xe có sẵn: khung bộ phận có mục gập **Hoạt động N** (`BuiltInDemos`) liệt kê tên hoạt động và các bước, chỉ xem, dòng dẫn sang bản mô phỏng. Xe thêm trên Portal: Unity dùng đúng `title` / `caption` Web lưu nên tự khớp.
**Kiểm tra**: typecheck, lint, prettier sạch; mọi bộ phận trong dữ liệu xuất có trong file Web, tối đa 9 hoạt động / bộ phận như Unity. Backend local + Postgres (`AGVS.CT-Duy`): F16D ▸ Cụm đèn trước "Hoạt động 4", "Đèn dừng đỗ & đèn cốt" 5 bước đúng chữ Unity.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-21 · WEB-HOAT-DONG-CHI-TEN · Model có clip chỉ liệt kê tên các bước, bỏ phát hoạt cảnh trên Web

**Đã làm** (nhánh `feature/WEB-HOAT-DONG-CHI-TEN`, PR #263; Duy 21/12: hoạt cảnh trên Web lỗi và thiếu, chỉ để tên các bước, muốn xem thì vào Unity): chế độ Hoạt động của xe có model kèm clip — bấm hoạt động chỉ chọn bộ phận, không phát; bỏ nút Chạy thử (thanh công cụ, phím Space, cột phải); cột phải liệt kê tên từng bước; cột trái đổi biểu tượng Play thành danh sách. Soạn tay (dòng thời gian) giữ nguyên.
**Kiểm tra**: typecheck, lint sạch; Backend local (F16E): bấm "Mở và đóng cửa cabin phải" không có thanh phát, cột phải 2 bước.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-21 · WEB-DUYET-TIM-LOC-XE · W-09 mới nhất trước, tìm và lọc theo xe; "Thùng rác" thành "Lưu trữ"

**Đã làm** (nhánh `feature/WEB-DUYET-TIM-LOC-XE`; Backend `feature/BE-DUYET-TIM-LOC-XE` contract.69; Duy 21/12):

- W-09 Chờ duyệt: bỏ nút Cũ nhất / Mới nhất, luôn mới nhất trước (`sort=-submittedAt`); ô tìm theo tên, mã bài, người soạn (chờ 300 ms rồi gửi `q`), lọc xe bằng `FilterPills` (`useVehicles`, gửi `vehicleId`); đổi tìm / lọc về trang 1; không có kết quả thì báo khác với hàng chờ trống. `gen:api` theo contract.69.
- W-04 Xe và thiết bị, W-15 Bản phát hành: chữ "Thùng rác" thành **Lưu trữ** (nút, tiêu đề, hộp xác nhận, thông báo, nhãn nhật ký hệ thống), biểu tượng `Archive` thay `Trash2` ở nút mở Lưu trữ. Nút Xoá / Xoá vĩnh viễn giữ nguyên.

**Kiểm tra**: typecheck, lint, build sạch. Chrome + Backend nhánh trên (Postgres dev): W-09 gửi `sort=-submittedAt`, lọc F4D và tìm "dolly" ra đúng bài; W-04 (`AGVS.CT-Duy`) và W-15 (`AGVS.Admin`) có nút Lưu trữ, không còn chữ Thùng rác.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-21 · WEB-DUYET-GIAO-BAI-LOC · W-09 xếp mới nhất / cũ nhất, hộp Giao bài có tìm và lọc, viên thông tin lớp ngang hàng

**Đã làm** (nhánh `feature/WEB-DUYET-GIAO-BAI-LOC`; Backend `feature/BE-DUYET-SAP-XEP` contract.68; Duy 21/12):

- W-09 Chờ duyệt: nút **Cũ nhất trước / Mới nhất trước** (`FilterPills`) cạnh tiêu đề, đổi thì về trang 1; mặc định cũ nhất trước. `useReviewQueue(page, newestFirst)` gửi `sort=-submittedAt`. `gen:api` theo contract.68.
- Hộp **Giao bài cho lớp** rộng `max-w-5xl`, hai cột: trái `ExercisePicker` (ô tìm theo tên / mã / người soạn, lọc Tất cả · Của tôi · Luyện tập · Tự soạn, lọc xe khi có hơn một xe, danh sách cuộn, mới cập nhật lên đầu, mỗi dòng mã · xe · loại · người soạn · ngày); phải bài đã chọn, phiên bản, hạn nộp, tuỳ chọn. Màn hẹp xếp một cột.
- W-11 đầu trang lớp: bốn viên Khoá / Giảng viên / trạng thái / nhận học viên cùng cao (`h-8`), thẳng hàng (biểu tượng `size-4`, viên Khoá trong link `inline-flex`).

**Kiểm tra**: typecheck, lint, build sạch. Chrome + Backend nhánh trên (Postgres dev): W-09 `AGVS.CT-Duy` đổi thứ tự đúng; `AGVS.TM-Hoang` hộp giao bài tìm "F16D" còn 15 / 23 bài, chọn bài hiện phiên bản; bốn viên cao 32 px cùng hàng; 390 px không cuộn ngang.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-20 · WEB-UI-ISSUE-2012 · Sửa lỗi giao diện theo "UI issue.pdf", P-10 bài đã duyệt

**Đã làm** (nhánh `fix/WEB-UI-ISSUE-2012`; Duy 20/12: test luồng demo hội đồng + tài liệu 15 lỗi UI/UX, hợp lí thì sửa; Backend `fix/BE-UI-ISSUE-2012`):

- P-10: mở lại trang duyệt bài đã duyệt / trả lại (Back, tải lại) không còn nút Duyệt / Trả lại, Chạy thử; ghi "vN đã xử lý … bởi … lúc …, chỉ xem".
- #01 Tổng quan: thẻ Đang tập ngay là thẻ thường (không còn nền sáng chói ở giao diện tối); ô Giáo trình ở thẻ Xe không cắt mã.
- #02 W-13: lượt bị ngắt không gắn cúp (Backend bỏ % thời gian của lượt bị ngắt nên không còn "Nhanh"). #06 W-12: đã có lượt mà chưa xong ghi "Chưa hoàn thành" thay "Chưa làm".
- #03 / #14: dải tab trên thanh trên cùng chỉ hiện từ 1440 px (màn nhỏ hơn bị cắt, thanh bên đã có đủ mục); thanh bên thu gọn ẩn thanh cuộn.
- #04 W-07 ở 390 px: ô tìm chiếm cả dòng, ẩn cột Xe để nhãn trạng thái không bị cắt. #05 duyệt bài: ô Xe chỉ xem không còn hướng dẫn "Xoá hết giai đoạn… để đổi xe".
- #07 / #08 đăng nhập: nút chọn xe vùng bấm 24 px; khối tiêu đề không chạy lại hiệu ứng mờ khi đổi cỡ cửa sổ.
- #09 / #10 thẻ lớp, thẻ khoá: chữ phụ xuống dòng thay vì bị cắt. #11 Giáo trình: cột PDF không gãy tên tài khoản, cột "Kịch bản" gọn.
- #12 W-06: bỏ mã kỹ thuật (COLLISION_CRITICAL…) dưới tên loại lỗi. #13: "prototype value" → "Đề xuất của nhóm", gợi ý "(từ 1 đến 5 giây)" không gãy dòng.
- Không sửa: #15 (xe nháp chưa có model — dữ liệu thử), lẫn dữ liệu test ("test", "Class 2", "aaa") là dữ liệu trên VPS.

**Kiểm tra**: typecheck, lint, build sạch. Chrome + Backend nhánh sửa (CSDL dev, `AGVS.CT-Duy`): Tổng quan tối, Lớp học, Khoá học, Giáo trình, Điểm trừ, Giới hạn tốc độ, P-10 bài đã duyệt; 1280 px dải tab ẩn, 1440 px hiện; 390 px W-07 không cuộn ngang; nút chọn xe đăng nhập cao 24 px; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-20 · WEB-BO-XEP-LOAI · Bỏ xếp loại Giỏi / Khá / Trung bình

**Đã làm** (nhánh `feature/WEB-BO-XEP-LOAI`; Backend #297; Duy 20/12: bỏ xếp loại Giỏi - Khá - Trung bình, xuất báo cáo cũng bỏ): Tiến độ lớp bỏ nhãn xếp loại ở ô, cột Xếp loại thành **Thời gian** (Nhanh / Đúng giờ / Chậm), bỏ ô đếm xếp loại; báo cáo khoá bỏ cột và dòng xếp loại; W-12 bỏ cột Xếp loại; W-13 bỏ ô Xếp loại; W-06 nhóm "Xếp loại trình độ" chỉ còn mốc thời gian (mốc điểm vẫn gửi lại giá trị đang có). `LevelBadge` → `shared/components/TimeBadge`, bỏ `LEVEL_LABELS`, `LevelCountsLine`. API không đổi.
**Kiểm tra**: typecheck, lint, build sạch. Chrome (mock, vai TM): W-12 và W-06 không còn chữ Giỏi, W-06 còn nhóm Xếp loại thời gian; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-20 · WEB-BAI-TAP-COT-THOI-GIAN · W-07 cột Thời gian không xô lệch, một nút Soạn bài mới

**Đã làm** (nhánh `fix/WEB-BAI-TAP-COT-THOI-GIAN`; Duy 20/12): đổi cách xếp thì dòng có nhiều nút (Sửa, Rút bài, Ngừng dùng) xuất hiện / biến mất làm các cột xô lệch, nút xếp chạy chỗ khác — cột thao tác cố định `lg:w-[28rem]`, cột Người soạn `w-48`, Trạng thái `w-64`, Thời gian `w-32`. Tiêu đề cột Cập nhật đổi thành **Thời gian**. Bỏ nút Soạn bài mới ở đầu trang Bài tập — thanh trên cùng đã có.
**Kiểm tra**: typecheck, lint, build sạch. Chrome (mock, hai bộ dữ liệu khác nhau theo cách xếp): tiêu đề Thời gian x = 1003 → 1002 px sau khi bấm; trang còn một nút Soạn bài mới.

### 2026-12-20 · WEB-GIAO-TRINH-GAN-XE · Gán giáo trình cho một hoặc nhiều xe / thiết bị (contract.67)

**Đã làm** (nhánh `feature/WEB-GIAO-TRINH-GAN-XE`; Backend #295; Duy 20/12: tải giáo trình lên thì gán cho 1 hoặc nhiều loại xe): `gen:api` theo contract.67. Hộp **Tải lên bản giáo trình**: sau khi đọc PDF có ô **Dùng cho xe / thiết bị** (`VehiclePicker`: nhóm Xe · Thiết bị kéo đẩy, chọn nhiều, chọn sẵn xe máy chủ gợi ý — bản đã gán thì giữ, bản mới theo bản mới nhất cùng mã), bỏ trống thì không lưu được. Trang Giáo trình thêm cột **Dùng cho** (tên các xe) và nút **Gán xe** mở `ManualVehiclesDialog` sửa danh sách (`PUT /syllabi/{id}/vehicles`). Ô Giáo trình ở Thông tin xe hiện cả với xe / thiết bị tự thêm. Vehicles export thêm `useAllVehicles`, `groupOf`, `GROUP_LABELS`. W-14: `MANUAL_UPLOADED` vào `ACTION_LABELS`, thêm `MANUAL_VEHICLES_SAVED` "Gán giáo trình cho xe".
**Kiểm tra**: typecheck, lint sạch. Chrome + Backend #295 (Postgres dev, `AGVS.CT-Duy`): cột Dùng cho M-095 → Dolly, F4D; M-096 → F16D, 2 cần kéo; Gán xe thêm F16E → toast, F16E ở W-04 hiện VJC-VJAA-M-096, bỏ ra như cũ; tải PDF M-096 đang có → 3 xe chọn sẵn, bỏ hết bấm Lưu → "Chọn ít nhất một xe / thiết bị dùng giáo trình này." (không bấm lưu thật).
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-19 · WEB-BAI-TAP-SAP-THEO-NGAY · W-07 mới nhất trước, bấm cột để đổi cách xếp

**Đã làm** (nhánh `feature/WEB-BAI-TAP-SAP-THEO-NGAY`; Duy 19/12: bài vừa tạo đang ở cuối, muốn lên đầu; cột ngày có nút xếp mới nhất / cũ nhất): W-07 mặc định `sort=-updatedAt` (bài vừa tạo / sửa lên đầu — thay cách xếp theo mã của Duy 01/12). Tiêu đề cột **Cập nhật** là nút: bấm đổi mới nhất ↔ cũ nhất trước (mũi tên xuống / lên). Tiêu đề **Bài tập** bấm để xếp theo mã bài như Unity (bấm lại về mới nhất). Cách xếp giữ trên URL (`?sort=updatedAt|code`, trống = mới nhất), đổi cách xếp về trang 1. Backend sẵn có `sort`, không đổi.
**Kiểm tra**: typecheck, lint, build sạch. Chrome (mock): tải trang gửi `sort=-updatedAt`; bấm Cập nhật → `updatedAt`; bấm Bài tập → `code`; bấm Cập nhật → về `-updatedAt`, URL bỏ `sort`.

### 2026-12-19 · WEB-DS-XE-CUON-RIENG · Danh sách xe W-04 cuộn riêng

**Đã làm** (nhánh `fix/WEB-DS-XE-CUON-RIENG`; Duy 19/12: nhiều model thì chọn xe ở cuối phải cuộn lên đầu mới thấy nút Quản lý): cột thẻ xe bên trái (màn ≥ 1024 px) dính dưới thanh trên cùng, cao tối đa bằng màn hình, cuộn riêng — chi tiết và nút Quản lý / Xoá / Ngừng dùng bên phải luôn ở trong màn hình. Xe đang chọn nằm ngoài vùng nhìn của danh sách (mở từ đường dẫn) thì danh sách tự cuộn tới, không cuộn cả trang. Màn hẹp giữ như cũ.
**Kiểm tra**: typecheck, lint, build sạch. Chrome (mock, danh sách giả 8 xe): cột trái `position: sticky`, cao 768 / nội dung 2274 px; chọn xe thứ 8 → tiêu đề, nút Quản lý, Xoá bản nháp hiện ngay ở đầu cột phải.

### 2026-12-19 · WEB-DEN-SANG-CHAY-THU · Đèn bật thấy được khi chạy thử; bật Hiện cho học viên lưu kèm chữ chưa lưu

**Đã làm** (nhánh `fix/WEB-DEN-SANG-CHAY-THU`; Duy 19/12, xe F16E trên VPS):

- Hoạt động đèn (LIGHT, kể cả hoạt động nháp "Bật …" lấy từ model) chạy thử không thấy gì: chỉ đổi màu phát sáng, kính đèn trắng trên thân trắng không có bloom nên không khác. `ModelAnimator` thêm quầng sáng (Sprite cộng sáng, gradient tròn) ở tâm mảnh đèn đang bật, cỡ 2,2 lần mảnh; màu theo tham số `color`, không có thì màu kính nếu đậm (đèn hậu, xi nhan) hoặc vàng ấm. Quầng kéo về phía camera nửa cỡ để mặt thân xe không cắt nửa quầng, không nhận bấm chọn; tắt / hết hoạt động / `reset` thì gỡ.
- Điền vị trí, chức năng xong chưa bấm Lưu mà bật Hiện cho học viên thì Backend từ chối ("chưa có vị trí, chức năng" — máy chủ xét chữ đã lưu). `ComponentPanel`: bật hiện thì kiểm chữ đang soạn theo luật đang hiện (thiếu thì đánh dấu ô, báo một câu), chữ đổi thì lưu trước rồi mới bật. Nút con mắt ở cây bộ phận (màn soạn xe mới và xe có sẵn) với bộ phận đang mở ở cột phải đi qua cùng đường (`ComponentPanelHandle`).
- Màn Quản lý ▸ Bộ phận của xe có sẵn (`BuiltInEditor`) cùng bố cục màn soạn xe tự thêm (Duy 19/12, ảnh F16E): thanh công cụ (`EditorToolbar`: chế độ Bộ phận, Về góc mở đầu, Phóng tới phần đang chọn — phím F, gập cột trái / phải), đầu cột trái là tab "Bộ phận N" (`SideTab` tách ra file riêng, dùng chung), cây không còn đánh số; cột gập được như màn soạn.
  **Kiểm tra**: typecheck, lint sạch. Trang thử tạm (Vite + Chrome GPU thật): hộp trắng có đèn trắng và đèn đỏ, chạy LIGHT → quầng vàng ấm / đỏ quanh đèn, tắt thì hết. Bật hiện khi chưa lưu: chưa chạy được trên trình duyệt (mock không có bộ phận khớp model ở màn soạn) — Duy kiểm trên VPS.

### 2026-12-19 · WEB-NEN-MODEL-3D · Nén ảnh bề mặt model 3D về 1024 px

**Đã làm** (nhánh `feature/WEB-NEN-MODEL-3D` từ develop; Duy 19/12 sau WEB-KHUNG-3D-DUNG-CHUNG): 23 ảnh 2048 px của F16D khiến lúc đẩy model lên GPU
tốn ~470 MB bộ nhớ đồ hoạ, nên lần đầu mở khung 3D khựng. Thu ảnh bề mặt về tối đa 1024 px (WebP), nén lại Draco, **giữ nguyên node, tên node,
thứ tự** (màn soạn tra tên theo chỉ số node; khung bao, dáng xe không đổi): `npx @gltf-transform/cli resize <in> <tmp> --width 1024 --height 1024`
rồi `npx @gltf-transform/cli draco <tmp> <out>`. Áp cho `models/f16d.glb` 6,42 → 2,97 MB, `f4d.glb` 2,41 → 1,41 MB, `explore/f16d.glb`
10,62 → 4,58 MB, `explore/f4d.glb` 2,09 → 1,83 MB (dolly, cần kéo không có ảnh > 1024 nên giữ). Bộ nhớ GPU ước tính F16D 468 → 159 MB, F16D
Tìm hiểu 652 → 216 MB. Đã thử `optimize` (gộp lưới 519 → 42) nhưng gộp giữ phép xoay của node làm hộp bao đổi, xe F16D to hơn bản đã duyệt — bỏ.
**Kiểm tra**: build sạch; so tên node từng file trước / sau giống hệt. Chrome headless GPU thật: landing tải lần đầu 3,0 → 2,1 s, long task
1,9 → 0,9 s (localhost, trên VPS còn đỡ thêm phần tải 6,4 → 3,0 MB). Ảnh F16D / F4D ở hero giống bản cũ; màn Thông tin xe (mock) hiện model F16D Tìm hiểu.
**Lưu ý**: xuất lại model từ Unity thì chạy lại 2 lệnh trên.

### 2026-12-19 · WEB-KHUNG-3D-DUNG-CHUNG · Một bộ vẽ WebGL dùng chung cho các khung 3D

**Đã làm** (nhánh `feature/WEB-KHUNG-3D-DUNG-CHUNG` từ develop; Duy 19/12: chuyển tab có model bị giật, chọn cách gộp một khung vẽ cho cả Portal và landing):
`shared/three/` — `sharedRoot.ts` dựng một root r3f trên canvas ngoài DOM ở lần đầu có khung 3D và giữ suốt phiên; `GLView` là `<canvas>` 2D thường
nằm đúng chỗ trong trang, cảnh của nó gửi sang root chung (`slotStore`); `SharedScene` mỗi khung hình vẽ từng khung vào góc bộ đệm WebGL rồi
`drawImage` sang canvas 2D (nên lớp chồng, bo góc, độ mờ, cuộn khuất dưới thanh trên cùng giữ như cũ — không dùng drei `View` vì canvas phủ cả cửa sổ
vẽ đè header landing). Không còn khung nào thì `frameloop` = `never`. `VehicleModelStage` (đăng nhập, Tổng quan, thẻ xe W-04, `VehicleBrief`) và
`VehicleStage` (hero landing, `OrbitControls` nghe trên canvas của khung) chuyển sang `GLView`; `VehicleModelView` giữ ảnh tĩnh tới khi model dựng xong,
lỗi cảnh một khung thì khung đó về ảnh. Khung soạn `ModelViewer` (W-04 soạn xe) vẫn `<Canvas>` riêng: chọn mảnh, tay cầm, `Html`, chụp ảnh đại diện.
**Kiểm tra**: typecheck, lint, build sạch. Chrome headless GPU thật (Intel UHD), so bản develop: chuyển landing ↔ đăng nhập trước khựng 1,0–1,8 s mỗi lần,
nay khung chậm nhất 56–132 ms, long task 0 (lần đầu vào đăng nhập 0,76 s do dựng cảnh mới); Portal mock (vai TM) Kịch bản → Xe và thiết bị trước khựng
0,66 s, nay 35 ms. Ảnh: landing kéo xoay được, cuộn xuống header che đúng; đăng nhập, thẻ xe W-04 bo góc đúng.
**Còn lại**: model vẫn nặng (f16d.glb 6,7 MB) — nén texture (gltf-transform, WebP 1024) sẽ giảm thời gian lần đầu.

### 2026-12-19 · WEB-XEP-LOAI-TACH-THOI-GIAN · Xếp loại theo điểm, thời gian xếp riêng (contract.66)

**Đã làm** (nhánh `feature/WEB-XEP-LOAI-TACH-THOI-GIAN` tách từ #241 — merge sau #241; Backend `feature/BE-XEP-LOAI-TACH-THOI-GIAN`; Hoàng 19/12: điểm TB ≥ 80 thì phải Giỏi, thời gian xếp khác, tổng kết xếp khác): `gen:api` theo contract.66. W-06 nhóm Xếp loại trình độ chia 3 phần: Từng bài (Giỏi / Khá theo điểm bài), Tổng kết học viên (Giỏi / Khá / Trung bình theo điểm TB, mặc định 80 / 65 / 50), Thời gian (Nhanh / Đúng giờ, % ước tính). `LevelBadge` chỉ còn xếp loại điểm; `TimeBadge` mới ("Nhanh · 49%", `TIME_LABELS`) ở tab Tiến độ lớp, W-12 (cột Thời gian), W-13 (ô So với thời gian ước tính). Chữ giải thích ở Tiến độ lớp và báo cáo khoá theo luật mới.
**Kiểm tra**: typecheck, lint sạch. Edge headless + Backend nhánh BE (CSDL dev): K19-A tab Tiến độ — Bùi Anh An 82,7 Giỏi · Nhanh 49%; W-06 hiện 7 mốc 90 / 80 · 80 / 65 / 50 · 80 / 100; trang khoá học bấm Xuất PDF tải được file; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-19 · WEB-XUAT-BAO-CAO-KHOA · Xuất bản tổng kết khoá PDF / CSV (contract.65)

**Đã làm** (nhánh `feature/WEB-XUAT-BAO-CAO-KHOA`; Backend #292; Hoàng 19/12: làm thêm xuất báo cáo cấp độ khoá học): `gen:api` theo contract.65. Trang khoá học ▸ Báo cáo tổng kết khoá có nút **Xuất PDF** / **Xuất CSV** (`useCourseReportFile`, tên file do máy chủ đặt). PDF: ô tổng cả khoá, bảng các lớp, xếp loại theo lớp, học viên từng lớp; CSV mỗi dòng một học viên × một lớp. Giảng viên chỉ nhận lớp của mình.
**Kiểm tra**: typecheck, lint sạch. Backend #292 local: API trả PDF, CSV Khoá chung cho Training Manager và giảng viên. (nút Xuất PDF bấm thử trên Edge ở mục WEB-XEP-LOAI-TACH-THOI-GIAN)
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-19 · WEB-HOAT-DONG-GON · Chế độ Hoạt động gọn, ô chữ tự giãn

**Đã làm** (nhánh `feature/WEB-HOAT-DONG-GON`; Hoàng 19/12: phần hoạt động rối quá, thiết kế lại đơn giản; ô chữ nhiều thì tự giãn):

- Màn soạn xe ▸ Hoạt động: cột trái thay cây bộ phận (con mắt, số mảnh, kéo thả, hoạt động lồng nhau) bằng `ActionOutline` — chỉ hoạt động, gom theo bộ phận (tên kèm đường dẫn cha), mỗi dòng có tên, số bước, thời lượng, "ngừng dùng"; ô tìm khi > 8 hoạt động; bộ phận chưa có hoạt động gập ở cuối (chỉ model soạn tay) để chọn rồi Thêm hoạt động. Tab ghi "Hoạt động N".
- `components/ui/textarea`: tự giãn theo chữ (`field-sizing-content`), tối thiểu 5rem, tối đa 24rem rồi cuộn — mọi ô chữ nhiều dòng của Portal.
  **Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend local với F16E: cột trái 9 hoạt động theo 7 bộ phận, bấm "Mở và đóng cửa cabin trái" chạy thử trên model.
  **Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-19 · WEB-BO-PHAN-NHOM · Bộ phận nhóm không có chấm, không cần vị trí, chức năng

**Đã làm** (nhánh `feature/WEB-BO-PHAN-NHOM`; Hoàng 19/12: Bánh xe gồm 4 bánh con thì chấm ở 4 bánh, nhóm cha không cần chấm / thông tin; Backend #290, Unity `/main/develop/FIX-bo-phan-nhom`): `isGroup` (utils/componentTree, cùng luật Backend `VehicleRules.IsGroup`). Khung bộ phận nhóm: ghi chú "Bộ phận nhóm…", không nhắc ô thiếu, không bắt vị trí / chức năng khi lưu, không chấm và nút Về chỗ tự động; màn soạn không vẽ chấm khi chọn nhóm.
**Kiểm tra**: typecheck, lint, build sạch.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-19 · WEB-THEM-XE-CAU-TRUC · Hộp Thêm xe: cây bộ phận đánh số, lỗi model theo nhóm, nút tạo loại mới

**Đã làm** (nhánh `feature/WEB-THEM-XE-CAU-TRUC`; Hoàng 19/12, 3 ảnh hộp Thêm xe):

- Cấu trúc model: số liệu dạng viên; cây bộ phận đánh số theo cấp (1, 1.1, 1.2…), biểu tượng theo loại (cửa, chốt, đèn, bánh xe, nhóm…), nhóm in đậm kèm số bộ phận con, bộ phận con thụt vào có vạch nối, viên thời lượng clip.
- Lỗi model: dòng tóm tắt to ("Lỗi đặt tên bộ phận", hoặc "Model có 2 nhóm lỗi: tên bộ phận, clip chuyển động"), bên dưới từng nhóm (định dạng file, tên bộ phận, clip, cấu trúc, ảnh, dung lượng, khác) có số lỗi, từng lỗi tách đối tượng in đậm + lý do, dòng "Cách sửa". Nhóm nhận theo từ khoá trong câu lỗi của máy chủ (`ERROR_GROUPS`) — máy chủ đổi câu thì sửa ở đây.
- Thêm loại mới: nút **Tạo loại** cạnh ô tên (Enter cũng tạo), tạo xong chọn sẵn loại đó, báo "Đã tạo loại …".
  **Kiểm tra**: typecheck, lint sạch. Edge headless + Backend local với `F16E_dung_cau_truc.glb` / `F16E_loi_cau_truc.glb`: cây 11 bộ phận đánh số, lỗi hiện "Model có 2 nhóm lỗi: tên bộ phận, clip chuyển động"; tạo loại "Xe nâng hàng thử" → chọn sẵn, có thông báo.
  **Ảnh hưởng Agent-Rules**: 03.

### 2026-12-19 · WEB-QUAN-LY-THONG-TIN-MODEL · Phần Thông tin có model bên trái, ô thông số gợi ý "Nhập…"

**Đã làm** (nhánh `feature/WEB-QUAN-LY-THONG-TIN-MODEL`; Thái Minh Hoàng 19/12): màn Quản lý ▸ Thông tin chia hai cột trên màn ≥ 1024 px — trái là model 3D đang dùng (xem, xoay, phóng; xe có sẵn lấy model Unity xuất, xe / thiết bị tự thêm lấy bản đang dùng, chưa có model thì nhắc tải ở phần Bộ phận), dính khi cuộn; phải là form (rộng tối đa 46rem). Màn hẹp xếp dọc, model trên. Ô thông số gợi ý "Nhập tên thông số…", "Nhập giá trị kèm đơn vị…", "Nhập mục…" thay ví dụ áp suất lốp. `ViewerPane` nhận `emptyText` (khung chỉ xem, không nút Tải model).
**Kiểm tra**: typecheck, lint sạch. Edge headless + Backend local: F16D ▸ Quản lý ▸ Thông tin có model bên trái (canvas vẽ), form bên phải, gợi ý mới; không lỗi JS. **Chưa kiểm**: xe / thiết bị tự thêm (CSDL dev không có).
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-18 · WEB-QUAN-LY-CHI-TIET · Số thứ tự như Unity, khung bộ phận rộng, công tắc Hiện cho học viên, thông tin xe khi soạn bài

**Đã làm** (nhánh `feature/WEB-QUAN-LY-CHI-TIET`; Duy 18/12):

- Màn Quản lý ▸ Bộ phận (xe có sẵn): cây và bảng W-04 đánh số theo thứ tự danh sách Tìm hiểu xe của Unity (ngoài xe trước, cabin sau, rồi thứ tự hiện); hai cột trái / phải kéo giãn được (phải 288 – 640 px, nhớ trên máy); khung bộ phận có mục "Mảnh 3D N" liệt kê mảnh con, bấm để nhìn trên model.
- "Hiện cho học viên" là công tắc gạt, chữ giải thích vào biểu tượng (i) khi rê chuột / đặt tiêu điểm; "Cho học viên xem thao tác" cũng vậy.
- W-08: chọn xe thì hiện thông tin sơ bộ (model 3D, mã · loại, 4 thông số đầu, tóm tắt Tổng quan).
- Chữ "Cách sử dụng" của 5 xe / thiết bị đổi thành cách dùng xe thật ở Backend (#288) và Unity; Web không phải sửa.
  **Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend nhánh BE-CACH-SU-DUNG-XE: F16D cây 35 dòng đánh số 1 – 35, Bánh xe & lốp: công tắc `role=switch` bật, rê (i) hiện chú thích, 16 mảnh 3D; W-08 chọn F16D hiện thông tin sơ bộ; không lỗi JS.
  **Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-18 · WEB-QUAN-LY-XE · Nút Quản lý: sửa ở trong, W-04 chỉ xem

**Đã làm** (nhánh `feature/WEB-QUAN-LY-XE`; Duy 18/12: mỗi model có nút quản lý, vào đó điền thông tin xe và thông tin bộ phận, bật / ngừng dùng; ở ngoài là bản sau khi đã sửa):

- W-04: mọi xe / thiết bị (có sẵn lẫn tự thêm) có tab Thông tin (`VehicleInfoView`: tên, mã, nhóm, giáo trình, thông số, chữ Tổng quan) và Bộ phận (`ComponentsTab readOnly`, không nút sửa / ngừng dùng) — chỉ xem. Nút **Quản lý** thay nút Chỉnh sửa. Ngừng dùng / dùng lại / xoá cả xe vẫn ở W-04.
- Màn Quản lý `/portal/vehicles/:id` có hai phần (`ManageTabs` ở đầu trang): **Thông tin xe / thiết bị** (`?tab=info`, form tên, thông số, Tổng quan — chuyển từ W-04 vào) và **Bộ phận** (màn soạn xe tự thêm / màn chỉnh sửa xe có sẵn: chữ bộ phận, hiện cho học viên, chấm). Nút Quản lý mở phần Thông tin.
  **Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend develop: W-04 F4D không còn ô nhập, tab Bộ phận không còn nút sửa / ngừng dùng; Quản lý → `?tab=info` có form tên; Bộ phận → cây 35 bộ phận; xe tự thêm (moóc thử) có 2 phần; không lỗi JS.
  **Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-18 · WEB-NUT-CHINH-SUA · Một nút Chỉnh sửa cho mọi xe / thiết bị

**Đã làm** (nhánh `feature/WEB-NUT-CHINH-SUA`; Duy 18/12: không gọi "Đặt chấm", phải là vào phần chỉnh sửa; vào chỉnh sửa thì bộ phận có thông tin đồng nhất như phần thêm):

- W-04 thay "Soạn model và bộ phận" (xe tự thêm) và "Đặt chấm trên model" (xe có sẵn) bằng một nút **Chỉnh sửa**, cùng mở `/portal/vehicles/:id`.
- Màn chỉnh sửa xe có sẵn dùng chính khung bộ phận của xe tự thêm (`ComponentPanel builtIn`): Hiện cho học viên, chấm (Về chỗ tự động), Tên / Vị trí / Chức năng, Cách dùng / Kiểm tra / An toàn, Lưu / Huỷ thay đổi. Bỏ những gì nằm sẵn trong bản mô phỏng: xoá bộ phận, gán mảnh, khu vực, hoạt động. Cây có cả bộ phận đang ẩn, con mắt bật / tắt; đổi bộ phận khi chữ chưa lưu thì hỏi.
  **Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend develop (CSDL dev): F16D ▸ Chỉnh sửa ▸ Bánh xe & lốp: đủ ô chữ, 4 chấm, không có ô Khu vực / nút Xoá; sửa Vị trí → Lưu → máy chủ nhận (đã trả lại chữ gốc); không lỗi JS.
  **Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-18 · WEB-CHAM-MAN-SOAN · Chấm của xe có sẵn chuyển về màn soạn

**Đã làm** (nhánh `feature/WEB-CHAM-MAN-SOAN`; Duy 18/12: thống nhất giao diện chấm, để trong phần chỉnh sửa thôi): bỏ tab Chấm trên model ở W-04; xe / thiết bị có sẵn có nút **Đặt chấm trên model** mở `/portal/vehicles/:id` — trước chuyển về W-04, nay là `BuiltInEditor` cùng bố cục màn soạn xe tự thêm: cây bộ phận (chỉ chọn, không kéo thả / menu, số mảnh theo model Unity), model ở giữa (`ViewerPane` nhận `path` của model Unity xuất), khung thuộc tính bên phải (khu vực, số mảnh, chấm tự đặt / đặt tay, Nhìn bộ phận, Về chỗ tự động). Không đổi Backend / Unity.
**Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend develop (CSDL dev): W-04 F16D bấm Đặt chấm trên model → màn soạn; Bánh xe & lốp 4 chấm, kéo → lưu [1.094, 0.448, 0.186], 1 chấm, Về chỗ tự động → null, 4 chấm; vô-lăng 1 chấm; dolly 4 chấm; F4D gương 2 chấm; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-18 · WEB-CHAM-XE-CO-SAN · Kéo chấm bộ phận cho 5 xe / thiết bị có sẵn (contract.64)

**Đã làm** (nhánh `feature/WEB-CHAM-XE-CO-SAN`; Backend #286; Unity `/main/develop/FEAT-cham-xe-co-san`; Duy 18/12: tiếp chấm cho các bộ phận và xe khác — chọn 5 xe có sẵn): W-04 xe / thiết bị có sẵn thêm tab **Chấm trên model** (`?tab=anchors`): danh sách bộ phận đang dùng theo Ngoài xe / Trong cabin, model 3D Unity xuất (F16D 11 MB, F4D 2,2 MB, 2 cần kéo, dolly; tải khi mở tab), bộ phận chọn tô cam và có chấm đúng chỗ bản mô phỏng đặt (bánh xe 4 chấm…), kéo chấm rồi thả ra thì lưu (còn một chấm), Về chỗ tự động, Nhìn bộ phận; bấm mảnh trên model chọn bộ phận. Bộ phận cabin: chấm không bị vách che, kéo theo mảnh gần nhất trên tia chuột. Sửa kèm (cũng có ở xe tự thêm): kéo chấm xong bấm Về chỗ tự động thì chấm vừa kéo hiện lại.
**Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend #286 (CSDL dev): F16D bánh xe 4 chấm, kéo → lưu [1.131, 0.483, 0.139], còn 1 chấm, Về chỗ tự động → null, 4 chấm; vô-lăng (cabin) 1 chấm kéo được; dolly bánh xe 4 chấm; F4D gương 2 chấm; không lỗi JS.
**Chưa kiểm**: so với chấm trong bản mô phỏng (cần bản build Unity mới).
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-18 · WEB-CHAM-BO-PHAN · Kéo chấm của bộ phận trên model, hộp Thêm rộng hai cột (contract.63)

**Đã làm** (nhánh `feature/WEB-CHAM-BO-PHAN`; Backend `feature/BE-CHAM-BO-PHAN`; Unity `/main/develop/FEAT-cham-bo-phan`; Duy 18/12: phóng to chỗ tải file theo chiều ngang; bật hiện cho học viên thì có chấm như Unity, kéo được nhưng chỉ trong vùng cho phép):

- Hộp Thêm xe / thiết bị rộng tới `max-w-5xl` trên màn ≥ 1024 px: trái tên / mã / loại, phải file + cấu trúc model (cây cao hơn).
- `AnchorMarker` (drei `Html`): chế độ Bộ phận, bộ phận đang chọn đang hiện cho học viên, không gán mảnh / soạn hoạt động → chấm trắng. Chưa đặt: vị trí tính đúng công thức Unity (mảnh thuộc node gần nhất đi ngược lên cây, chỉ bộ phận đang hiện; bộ phận nhóm mỗi con một chấm nhích lên). Kéo: chỉ nhận điểm tia chuột chạm đầu tiên là mảnh của bộ phận / bộ phận con, ra ngoài thì giữ điểm hợp lệ cuối; thả ra lưu, hỏng thì chấm về chỗ cũ. Chấm ở mặt khuất (bị thân xe che) mờ và không kéo được. Khung bộ phận ghi chấm đang tự tính hay đặt tay, nút Về chỗ tự động.
  **Kiểm tra**: typecheck, lint, build sạch. Edge headless (SwiftShader) + Backend nhánh BE (CSDL dev, moóc thử tạo rồi xoá): hộp Thêm rộng 1024 px; Cửa hông (4 cửa đang hiện) ra 4 chấm, 2 cửa mặt khuất bị che; kéo chấm Cửa trái sau rồi thả ra ngoài model → lưu [1.051, 0.863, -2.949], ghi "đã đặt tay", Về chỗ tự động → null; không lỗi JS.
  **Chưa kiểm**: so chấm Web với chấm trong bản mô phỏng trên cùng model (cần bản build Unity mới).
  **Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-18 · WEB-XEM-TRUOC-MODEL · Hộp Thêm xe / thiết bị hiện cấu trúc model ngay khi chọn file (contract.62)

**Đã làm** (nhánh `feature/WEB-XEM-TRUOC-MODEL`; Backend `feature/BE-XEM-TRUOC-MODEL`; Duy 18/12: thêm thiết bị thì load cấu trúc model hiện luôn để xem, catch tất cả exception): `gen:api` theo contract.62. Chọn file GLB trong hộp Thêm → máy chủ đọc thử (không lưu) → `ModelInspectionView`: dung lượng, tam giác, số mảnh, số bộ phận / có chuyển động; cây bộ phận P_ kèm loại và thời lượng clip; model không theo quy ước thì ghi tự thêm bộ phận sau; lỗi (file hỏng, quá cỡ, sai quy ước) hiện ngay và chặn Tạo bản nháp; cảnh báo hiện dưới. Đọc thử hỏng (mạng, máy chủ) thì vẫn tạo được. Chọn lại file nhanh thì bỏ kết quả của file cũ. Tạo xong: tải model, model theo quy ước thì lấy cấu trúc luôn (hỏng bước này thì báo và vẫn mở màn soạn). `structureNote` chuyển sang `utils/modelFile` dùng chung với hộp Model.
**Kiểm tra**: typecheck, lint, build sạch; rà các chỗ gọi API của feature vehicles đều có bắt lỗi. Edge headless + Backend nhánh BE (CSDL dev, thiết bị thử tạo rồi xoá): file cắt cụt → "File không phải GLB 2.0…", bấm Tạo bị chặn; `Mooc_hang_mau.glb` → "154,4 KB · 15.648 tam giác · 19 mảnh · 14 bộ phận · 7 có chuyển động", cây 14 dòng; Tạo → mở màn soạn, 14 bộ phận, 9 hoạt động; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-18 · WEB-NHOM-MANH-MODEL · Bộ phận nhóm tô cả bộ phận con, mảnh của model quy ước không gán tay

**Đã làm** (nhánh `feature/WEB-NHOM-MANH-MODEL`; Duy 18/12: Cửa hông là cha của 4 cánh cửa thì Chọn mảnh trên model làm sao): chọn bộ phận nhóm thì model tô và nút phóng tới cả mảnh của bộ phận con, cháu (`withDescendants`, utils/componentTree); bộ phận không mảnh riêng mà có con ghi "Bộ phận nhóm: hình là các bộ phận con, không cần mảnh riêng". Bộ phận lấy từ model theo quy ước (mã có trong `model.parts`): ẩn nút Chọn mảnh trên model, khoá công cụ Gán mảnh (G), ghi "Mảnh lấy từ model. Muốn đổi thì sửa trong Blender rồi tải model lại." — gán tay thì lần lấy cấu trúc sau ghi đè. Bộ phận thêm tay và model cũ vẫn gán mảnh như trước. Không đổi Backend.
**Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend develop (CSDL dev, moóc thử tạo rồi xoá): chọn Cửa hông → hai cánh cửa phải tô cam, có hai dòng ghi chú, không có nút Chọn mảnh, Gán mảnh bị khoá; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-18 · WEB-AN-BO-PHAN · Công tắc Hiện cho học viên, bộ phận mới ẩn sẵn (contract.61)

**Đã làm** (nhánh `feature/WEB-AN-BO-PHAN` tách từ `feature/WEB-LOC-TRANG-THAI-KEYFRAME` — merge sau #216; Backend `feature/BE-AN-BO-PHAN-MOI`; Duy 18/12 chọn cách B: không muốn học viên xem bộ phận nào thì không phải điền chữ, bộ phận mới ẩn sẵn): `gen:api` theo contract.61. Khung bộ phận: ô **Hiện cho học viên** thay nút Ngừng dùng / Dùng lại ở đầu khung (bỏ hộp xác nhận vì bật lại được ngay); nhãn "Đang ẩn"; bộ phận đang ẩn (kể cả do cha ẩn — ghi "Đang ẩn theo …") không nhắc / không bắt vị trí, chức năng; ô Cho học viên xem thao tác chỉ hiện khi bộ phận đang hiện. Cây: con mắt cạnh tên (ẩn thì luôn hiện, đang hiện thì khi rê chuột), dòng ẩn mờ đi. Lấy cấu trúc xong, thông báo nói bộ phận mới đang ẩn. `hiddenBy` (utils/componentTree) cùng luật Backend.
**Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend nhánh BE (CSDL dev, moóc thử tạo rồi xoá): lấy cấu trúc → 14 bộ phận RETIRED, "Còn thiếu 1" (chưa bật bộ phận nào), cây 14 con mắt gạch; bấm con mắt Cửa phải sau → Cửa phải sau và cha Cửa hông ACTIVE, "Còn thiếu 2" (chữ của hai bộ phận này); khung bộ phận ẩn: nhãn Đang ẩn, không nhắc ô thiếu; khung bộ phận hiện: có nhắc; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-18 · WEB-LOC-TRANG-THAI-KEYFRAME · W-04 lọc trạng thái, khung khoá trên thanh chạy thử

**Đã làm** (nhánh `feature/WEB-LOC-TRANG-THAI-KEYFRAME`; Backend `feature/BE-MOT-HOAT-DONG-CLIP`; Duy 18/12):

- W-04: bộ lọc dạng viên Tất cả / Đang dùng / Ngừng dùng / Bản nháp kèm số lượng của nhóm đang mở (`?status=`, giữ khi đổi xe / nhóm); xe trong URL không khớp bộ lọc thì mở xe đầu của danh sách đã lọc.
- Thanh chạy thử có dấu thoi ở mỗi khung khoá của clip trong model (STATE, CLIP), tính cùng luật thời gian với lúc phát: STATE đi đều từ mức trước tới mức đích nên khung khoá ở giây t của clip rơi vào đúng chỗ trên dòng thời gian của hoạt động.
- Backend đổi kèm: bộ phận có clip giờ chỉ một hoạt động nháp hai bước ("Nâng và hạ cần kéo"), Web không phải sửa.
  **Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend nhánh BE (CSDL dev, moóc thử tạo rồi xoá): `Mooc_hang_mau.glb` → 9 hoạt động, 7 cái hai bước; tab Thiết bị: "Tất cả (5) | Đang dùng (3) | Ngừng dùng (0) | Bản nháp (2)", lọc Bản nháp còn 2 thẻ, Đang dùng 3 thẻ, 390 px không cuộn ngang; Cần kéo → Chạy thử → thanh có 4 khung khoá, "Bước 1/2. Nâng cần kéo"; không lỗi JS.
  **Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-17 · WEB-AN-SUA-ANIM · Model theo quy ước: không soạn chuyển động trên Web

**Đã làm** (nhánh `feature/WEB-AN-SUA-ANIM`; Duy 17/12: không cho sửa anim, bỏ các nút liên quan — chọn chỉ áp cho model theo quy ước, giữ Chạy thử / Ngừng dùng / Xoá): model đang dùng có bộ phận theo quy ước (`parts`) thì chế độ Hoạt động chỉ còn Chạy thử và nút xem (bỏ Chọn, Trạng thái, Quay bánh, Đèn, Nâng cao, Hoàn tác / Làm lại, Hoạt động mới, Góc nhìn và phím tắt của chúng); danh sách hoạt động bỏ Sửa, đổi thứ tự, Thêm hoạt động, có dòng nhắc sửa clip trong Blender; bấm hoạt động trên cây thì chạy thử thay vì mở màn soạn; mục "Còn thiếu" của hoạt động mở danh sách của bộ phận. Model cũ không có clip vẫn soạn tay như trước. Không đổi Backend / Unity.
**Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend develop (CSDL dev, xe thử tạo rồi xoá): moóc `Mooc_hang_mau.glb` — thanh công cụ chỉ Chạy thử + nút xem, danh sách không Sửa / Đưa lên / Thêm hoạt động, còn Chạy thử / Ngừng dùng / Xoá, bấm hoạt động trên cây → chạy thử, không mở màn soạn; moóc `Mooc_hang_thu.glb` (không `P_`) — đủ công cụ soạn như cũ; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-17 · WEB-TU-GAN-TAT-THAO-TAC · Tải model tự lấy cấu trúc, công tắc tắt thao tác của bộ phận

**Đã làm** (nhánh `feature/WEB-TU-GAN-TAT-THAO-TAC`; Duy 17/12: anim phải tự gán theo; Training Manager tắt được thao tác để bộ phận chỉ còn thông tin, học viên không có Xem thao tác):

- Hộp Model: tải model theo quy ước (có node `P_`) thì tự dùng bản đó (xe bản nháp / ngừng dùng; còn thiếu tên đang dùng thì chỉ bản nháp) rồi tự lấy cấu trúc — một bước ra bộ phận + hoạt động. Xe đang dùng vẫn bấm Dùng bản này bằng tay; bấm xong cũng tự lấy cấu trúc. Nút Lấy cấu trúc từ model giữ để lấy lại.
- Khung bộ phận có ô **Cho học viên xem thao tác** (chỉ hiện khi bộ phận có hoạt động): tắt = mọi hoạt động của bộ phận ngừng dùng (`PUT …/actions/{id}/status`), máy chủ không gửi hoạt động ngừng dùng cho Unity và Unity vốn ẩn nút Xem hoạt động khi bộ phận không có hoạt động → chỉ còn thông tin; bật lại = dùng lại cả. Không đổi Backend / Unity.
  **Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend develop (CSDL dev, moóc thử tạo rồi xoá): tải `Mooc_hang_mau.glb` → "Đã tải và dùng bản 1. Tạo 14 … thêm 16 hoạt động", 16 hoạt động đang dùng; tải lần 2 → tự dùng bản 2, cập nhật 14; Chốt móc tắt → 2 hoạt động RETIRED, bật lại → ACTIVE; không lỗi JS.
  **Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-17 · WEB-XOA-VINH-VIEN-XE · W-04 xoá vĩnh viễn trong thùng rác xe (contract.60)

**Đã làm** (nhánh `feature/WEB-XOA-VINH-VIEN-XE`; Backend `feature/BE-XOA-VINH-VIEN-XE`; Duy 17/12): `gen:api` theo contract.60. Mỗi dòng thùng rác W-04 có thêm nút **Xoá vĩnh viễn** (đỏ) cạnh Khôi phục; hộp xác nhận nói rõ xoá hẳn model, bộ phận, hoạt động, file 3D, không khôi phục được. W-14 có tên hành động `VEHICLE_PURGED`.
**Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend #277 (CSDL dev): moóc thử có GLB → Xoá → Thùng rác → Xoá vĩnh viễn: hộp xác nhận ghi "Không khôi phục được", toast, dòng biến khỏi thùng rác, máy chủ xoá xe và thư mục GLB; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-17 · WEB-THUNG-RAC-XE · W-04 xoá xe / thiết bị ngừng dùng vào thùng rác (contract.59)

**Đã làm** (nhánh `feature/WEB-THUNG-RAC-XE`; Backend #275; Duy 17/12: xe / thiết bị đã ngừng dùng thì xoá được, xoá vào thùng rác, khôi phục được và khôi phục ra vẫn ngừng dùng): `gen:api` theo contract.59. Xe / thiết bị tự thêm đang ngừng dùng có nút **Xoá** cạnh Dùng lại (hỏi xác nhận, nói rõ model / bộ phận / hoạt động vẫn giữ); 5 cái có sẵn không có nút này. Đầu trang có nút **Thùng rác** kèm số lượng (`?view=trash`): bảng tên, nhóm, lúc xoá, nút Khôi phục; khôi phục xong mở thẳng xe đó ở trạng thái Ngừng dùng. W-14 có tên 2 hành động mới.
**Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend #275 (CSDL dev, moóc thử tạm đặt ngừng dùng rồi trả lại bản nháp): nút Xoá hiện cạnh Dùng lại, xác nhận → toast, moóc rời danh sách, nút Thùng rác có số 1; thùng rác có dòng moóc; Khôi phục → toast, mở moóc, nhãn Ngừng dùng; 390 px không cuộn ngang; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-17 · WEB-CLIP-TRANG-THAI · Bộ dựng model Blender trong hộp Model

**Đã làm** (cùng nhánh, plan `_handoff/Plan_ClipTrangThai_PhuongTien.md` giai đoạn 4): hộp Model có mục gập **Dựng model trong Blender: tải file mẫu và cách xuất** (`ModelKitGuide`): nút tải cả bộ (.zip), `Mooc_hang_mau.blend`, `kiem_tra.py`, `HUONG_DAN.md`; 5 bước dựng – kiểm – xuất; giới hạn file. Bộ nằm ở `public/kit`, chép từ `_handoff/bo-dung-model` (sửa bộ thì chép lại).
**Kiểm tra**: typecheck, lint, build sạch. `kiem_tra.py` chạy trên file mẫu: ĐẠT (14 bộ phận, 7 clip, 15 648 tam giác); file hỏng: 6 lỗi, thoát mã 1; luật khớp `GlbReader` Backend.
**Chưa kiểm**: người ngoài nhóm tự làm theo hướng dẫn trên Blender thật.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-17 · WEB-CLIP-TRANG-THAI · Trạng thái bộ phận từ clip của model (contract.58)

**Đã làm** (nhánh `feature/WEB-CLIP-TRANG-THAI`; Backend #273; Duy 16/12: chuyển động làm sẵn trong Blender, Web chỉ ghép; plan `_handoff/Plan_ClipTrangThai_PhuongTien.md` giai đoạn 2): `gen:api` theo contract.58. Hộp Model ghi số bộ phận đọc được, bộ phận đã mất ở bản mới, nút **Lấy cấu trúc từ model** (tạo / cập nhật bộ phận, thêm hoạt động nháp; lỗi máy chủ hiện nguyên). Kiểu **Trạng thái**: bấm cửa / chốt / cần trên model (mảnh của bộ phận con thì lấy bộ phận cha có clip) hoặc chọn trong ô Bộ phận, kéo thanh 0 – 100 % thấy ngay trên model; thời lượng = cả clip; chạy thử đi từ mức trước đó của bộ phận, bộ phận đang chạy được tô sáng. Thanh công cụ: Trạng thái, Quay bánh, Đèn; Xoay, Trượt, Rung, Animation vào menu Nâng cao; Tô sáng, Nhãn chữ không còn chọn được (dữ liệu cũ vẫn phát). Model theo quy ước thì bỏ 5 mẫu nhập trục / góc.
**Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend nhánh #273 (CSDL dev): tạo moóc từ `_handoff/thu-mooc-hang/Mooc_hang_quy_uoc.glb` → 14 bộ phận, 7 clip, 16 hoạt động nháp; soạn "Mở cửa trái, rút chốt" chỉ bằng bấm model + chọn bộ phận, không gõ trục / góc — lưu 2 chuyển động STATE (`cua_trai_truoc` 100 %, `chot_moc` 100 %, 1 giây, máy chủ ghi `clip`); thanh 0 → 100 % cửa trái trước trượt mở; chạy thử không lỗi; hộp Model 390 px không cuộn ngang.
**Chưa kiểm**: Unity phát STATE (giai đoạn 3); model nhiều cấp bộ phận lồng nhau ngoài moóc mẫu.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-16 · WEB-NUT-THUNG-RAC · W-15 nút Thùng rác ở đầu trang

**Đã làm** (nhánh `feature/WEB-NUT-THUNG-RAC`; Duy 16/12: thêm nút Thùng rác trong Bản phát hành cho dễ xem): đầu trang W-15 có nút Thùng rác (viền, kèm số bản trong thùng rác) cạnh Phát hành bản mới; trong thùng rác tiêu đề đổi thành "Thùng rác", nút đổi thành "Lịch sử phát hành" để quay về. Bỏ ô Xem ở bộ lọc. Vẫn dùng `?view=trash`.
**Kiểm tra**: typecheck, lint, prettier sạch.
**Chưa kiểm**: bấm thử trên trình duyệt (không có tài khoản Admin thử trên máy).
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-16 · WEB-XOA-BAN-PHAT-HANH · W-15 xoá bản phát hành qua thùng rác (contract.57)

**Đã làm** (nhánh `feature/WEB-XOA-BAN-PHAT-HANH`; Backend #271; Duy 16/12: xoá bản cũ để giảm dung lượng VPS, chỉ bản không dùng, qua thùng rác trước): `gen:api` theo contract.57. W-15 thêm ô Xem: Lịch sử phát hành / Thùng rác (`?view=trash`). Lịch sử: bản đang phát hành giữ nút Thu hồi, bản khác có nút Xoá (xác nhận, file vẫn còn). Thùng rác: cột Xoá lúc, nút Khôi phục và Xoá vĩnh viễn (xác nhận ghi tên file, dung lượng, không khôi phục được). W-14 có tên 3 hành động mới.
**Kiểm tra**: typecheck, lint, prettier sạch. Backend chạy được trên bản sao CSDL (migration áp dụng), test Backend 484/484.
**Chưa kiểm**: bấm thử trên trình duyệt (không có tài khoản Admin thử trên máy).
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-15 · WEB-DANH-GIA-LOP · Trạng thái lớp, trọng số bài giao, xếp loại trình độ, tổng kết lớp (contract.56)

**Đã làm** (nhánh `feature/WEB-DANH-GIA-LOP`; Backend `feature/BE-DANH-GIA-LOP`; hội đồng 12/12 — trạng thái lớp, báo cáo tổng kết lớp, phân loại trình độ theo thời gian, trọng số bài tập):

- P-11 / W-11: tạo lớp "Sắp mở"; nhãn Sắp mở / Đang học / Đã kết thúc; nút Bắt đầu lớp, Kết thúc, Mở lại lớp (có xác nhận). Lớp sắp mở chưa giao bài được.
- P-12: ô Trọng số ×1 – ×10 khi giao bài và sửa hạn; danh sách bài giao ghi "trọng số ×N".
- Tab Tiến độ thành Tổng kết lớp: 4 ô (làm hết, đạt hết, điểm TB theo trọng số, số học viên theo xếp loại), cột Xếp loại + % thời gian, nút Xuất PDF / CSV.
- W-12 cột Xếp loại; W-13 ô Xếp loại + % thời gian ước tính; báo cáo khoá có xếp loại cả khoá và từng lớp.
- W-06 tab Quy tắc chấm điểm: nhóm "Xếp loại trình độ" (5 mốc, kiểm Giỏi ≥ Khá, thời gian tăng dần).
- Xếp loại học viên = trung bình theo trọng số xếp loại các bài đã làm (Duy 15/12 nới); chú thích tab Tổng kết và báo cáo khoá ghi rõ.
- `shared/components/LevelBadge.tsx`, `shared/constants/levels.ts` dùng chung.
  **Kiểm tra**: typecheck, lint, build sạch; thử trình duyệt với Backend + CSDL demo cục bộ 32/32.
  **Thay đổi hợp đồng API**: dùng contract.56.
  **Ảnh hưởng Agent-Rules**: 03.

### 2026-12-15 · WEB-EDITOR-UI (E) · Dòng thời gian, 5 mẫu hoạt động

**Đã làm** (nhánh `feature/WEB-EDITOR-E-dong-thoi-gian`, sau #197): mở hoạt động thì dưới model có dòng thời gian (`Timeline`): bước xếp nối nhau, chú thích gõ ngay trên bước, thanh chuyển động kéo giữa đổi lúc bắt đầu, kéo hai đầu đổi thời lượng (dính 0,1 giây, mũi tên / Shift + mũi tên cho bàn phím), bấm thước để tua, chạy từ một bước, đổi chỗ / xoá / thêm bước, Lưu. Cột phải chỉ còn thuộc tính của bước hoặc chuyển động đang mở (`ActionEditor`, `MotionPanel` thay `MotionCard`). Nút Hoạt động mới (N) mở 5 mẫu `utils/actionTemplates`: Cửa trượt, Cửa bản lề, Quay bánh xe, Bật đèn, Nhấc chốt, và Trống; chọn mẫu rồi bấm mảnh thì số điền theo cỡ, chỗ của mảnh. Lưu lần đầu không còn làm ô đang gõ mất tiêu điểm.
**Kiểm tra**: typecheck, lint, build sạch. Edge headless + Backend thật (CSDL tạm), chạy lại cả bộ của C, D, E: 56 phép kiểm (5 mẫu lưu được, kéo thanh đổi thời lượng và lúc bắt đầu, một lần kéo là một lần hoàn tác, tua, thiếu chú thích thì báo đúng bước, 1440 px không cuộn trang, 390 px không cuộn ngang, giao diện tối).
**Chưa kiểm**: model có mảnh xoay sẵn trong file (F16D); màn cảm ứng; chạy trên bản mô phỏng với hoạt động soạn bằng màn mới (giai đoạn F).
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-15 · WEB-EDITOR-UI (D) · Kéo chuyển động ngay trên model, hoàn tác

**Đã làm** (nhánh `feature/WEB-EDITOR-D-keo-tren-model`, sau #196): thanh công cụ có nút cho từng kiểu chuyển động (lấy từ `/action-types`, cách hiện ở `utils/actionTools`): cầm công cụ rồi bấm mảnh là thêm với giá trị điền sẵn (`presetOf`), chưa mở hoạt động nào thì tự tạo cho bộ phận giữ mảnh đó. Trượt kéo mũi tên, Xoay bấm chấm ở mép làm bản lề rồi kéo vòng (`MotionGizmo`, dùng `TransformControls` của three): mảnh hiện luôn ở chỗ đang kéo, bắt dính 5 cm / 5°, giữ Shift kéo mịn 1 cm / 1°, khoá xoay camera khi kéo. Ô ít dùng của chuyển động vào mục Nâng cao. Ctrl+Z / Ctrl+Y: trong hoạt động là mọi thay đổi (`useActionDraft`, gõ liền nhau tính một lần), ngoài hoạt động là gán mảnh và xếp cây (`useUndoStack`). Luật chuyển động và API không đổi.
**Kiểm tra**: typecheck, lint sạch. Edge headless + Backend thật (CSDL tạm), 18 phép kiểm: kéo mũi tên ra 1,00 m và kéo vòng ra 65° không gõ số, bắt dính, lưu đúng trục và mảnh, chạy thử, hoàn tác / làm lại ở cả hai chế độ, bấm chấm bản lề, giao diện tối.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-15 · WEB-EDITOR-UI (C) · Thêm bộ phận chỉ bằng tên, ngay trên mảnh hoặc trong cây

**Đã làm** (nhánh `feature/WEB-EDITOR-C-bo-phan`, sau #195; cần Backend #267 / contract.55): bấm mảnh chưa gán thì menu hiện cạnh chỗ bấm (`PieceMenu`): gán vào bộ phận đang chọn / bộ phận khác, hoặc gõ tên là thành bộ phận mới. Phím N và nút Thêm bộ phận gõ tên ngay trong cây; menu ⋯ / chuột phải của dòng có Thêm bộ phận con và 4 lệnh xếp (thay hàng nút mũi tên, kéo thả giữ nguyên); quá 8 bộ phận thì có ô tìm. Vị trí, Chức năng để trống được khi còn là bản nháp, ô trống có lời nhắc. Cột phải xếp lại: Tên, Vị trí, Chức năng, Mảnh, phần còn lại gập. Mục đang sử dụng vẫn dùng hộp thoại đủ ô vì máy chủ đòi đủ chữ ngay. Hộp tạo mới gập ô Mã thành một dòng.
**Kiểm tra**: typecheck, lint sạch. Edge headless + Backend nhánh #267 (CSDL tạm), 17 phép kiểm: tạo 4 bộ phận của moóc không mở hộp thoại nào, gán sẵn mảnh, bộ phận con đúng cha, Esc thì thôi, menu xếp thứ tự, nhắc ô thiếu, điền sau rồi lưu.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-15 · WEB-EDITOR-UI (B) · Khung soạn mới: thanh công cụ, dải 4 bước, ba cột kéo được

**Đã làm** (nhánh `feature/WEB-EDITOR-B-khung-cong-cu`, sau #194; plan `_handoff/Plan_GiaoDien_SoanPhuongTien_Web.md` giai đoạn B): tách `VehicleEditorPage` thành `VehicleEditor` (trạng thái), `EditorHeader`, `EditorToolbar`, `ViewerPane`, `ResizeHandle`. Đầu trang còn một dòng: tên, dải Model · Bộ phận · Hoạt động · Sử dụng (thiếu thì có dấu, bấm tới đúng chỗ), đã lưu hay chưa. Thanh công cụ có hai chế độ Bộ phận / Hoạt động; chế độ Hoạt động vẫn giữ cây, hoạt động hiện ngay dưới bộ phận của nó. Cột trái có tab Bộ phận / Mảnh chưa gán; hai cột kéo được bề rộng, gập được, nhớ trên máy. Phím tắt 1, 2, V, G, N, C, F, phím cách, Ctrl+S. Vào màn soạn thì thanh bên Portal tự thu, thoát ra về như đã chọn. Cách lưu không đổi.
**Kiểm tra**: typecheck, lint sạch. Edge headless + Backend thật (CSDL tạm), 15 phép kiểm: tạo bộ phận, gán mảnh, phím tắt, gõ chữ không kích phím tắt, Ctrl+S lưu bộ phận và hoạt động, hỏi khi chưa lưu, chạy thử, đưa vào sử dụng, 1440 px không cuộn trang, 390 px không cuộn ngang, giao diện tối.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-15 · WEB-EDITOR-UI (A) · Gọi đúng "xe" và "thiết bị", Thêm xe không còn ra dolly

**Đã làm** (nhánh `feature/WEB-EDITOR-A-ten-goi`; Duy 15/12: "Thêm phương tiện" mà lại thêm được dolly; plan `_handoff/Plan_GiaoDien_SoanPhuongTien_Web.md` giai đoạn A): menu và trang W-04 tên "Xe và thiết bị", tab "Xe" · "Thiết bị kéo đẩy"; nút là "Thêm xe" / "Thêm thiết bị" theo tab, hộp tạo chỉ liệt kê loại của tab đó, loại thêm mới vào đúng tab. Câu thông báo, hộp xác nhận dùng `nounOf`.
**Kiểm tra**: typecheck, lint sạch. Edge headless + Backend thật (CSDL tạm): 6 phép kiểm — chữ ở trang, menu, hai hộp tạo, danh sách loại từng tab.
**Còn lại**: tab bên Unity đổi ở bản build sau; B – E của plan.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-14 · WEB-VEHICLE-CRUD (2b) · Soạn và chạy thử hoạt động của bộ phận trên model 3D (contract.54)

**Đã làm** (nhánh `feature/WEB-VEHICLE-CRUD-2b`; nhận xét hội đồng 12/12 điểm 2; plan `_handoff/Plan_CRUD_PhuongTien_Muc2.md` giai đoạn 2b; Web #191 đã merge):

- Chi tiết bộ phận có 2 tab Thông tin · Hoạt động. Tab Hoạt động: danh sách (số bước, thời lượng, Chạy thử, Sửa, đưa lên = thứ tự phím 1 – 9 trong bản mô phỏng, ngừng dùng / dùng lại, xoá có hỏi), quá 9 hoạt động thì nhắc bản mô phỏng chỉ hiện 9.
- Màn soạn chiếm chỗ cây bộ phận: tên, nguồn, ghi chú số liệu; mỗi bước có chú thích, "Lấy góc đang xem" (xem lại / bỏ), lưu ý, nguồn, thời gian dừng, đổi thứ tự / xoá; mỗi chuyển động chọn kiểu từ `/action-types` (Xoay, Trượt, Quay liên tục, Đèn, Rung, Tô sáng, Nhãn chữ, Animation có sẵn), mảnh mặc định là mảnh của bộ phận và bộ phận con, thêm mảnh bằng bấm trên model hoặc gõ tên; trục chọn theo hướng của xe hoặc tự nhập, tâm xoay chọn mép của mảnh hoặc bấm điểm trên model; animation có sẵn chọn theo tên, thời lượng tự tính theo tốc độ như máy chủ. Lỗi máy chủ ghi "Bước 2, chuyển động 1: …", tô đỏ đúng thẻ và mở sẵn chỗ sai.
- Chạy thử ngay trên model: chú thích từng bước, tạm dừng / chạy tiếp, tua, bước trước / sau, tốc độ ×0,5 – ×2, camera bay theo góc của bước, mảnh chính tô cam / phụ xanh, mũi tên hướng (xanh lá) và nhãn chữ; xong thì mảnh về chỗ cũ. Lúc đang soạn, chuyển động đang mở hiện trục, tâm, hướng ngay trên model.
- Rời trang / đổi bộ phận khi hoạt động chưa lưu thì hỏi. Đang soạn thì ẩn nút Model và Đưa vào sử dụng.
- Đổi model mà hoạt động trỏ tới mảnh / animation không còn: thẻ chuyển động báo "Thiếu trong model đang dùng", mục ở "Còn thiếu" mở đúng hoạt động và chuyển động hỏng.
  **Kiểm tra**: typecheck, lint, prettier, build sạch. 31 phép kiểm logic (thời gian bước giống `MotionMath`, nhịp chớp giống `BeaconFlash`, tốc độ / tua / trả về, xoay quanh bản lề đúng 90° khi cha có dời / xoay, mảnh con đi theo, trượt theo hệ xe, bỏ mảnh con trùng). Edge headless + Backend thật trên bản sao CSDL: 25 phép kiểm soạn (lưu, lỗi thiếu góc đúng chuyển động, tham số và góc nhìn lưu đúng, model đổi khi chạy thử và về như cũ, bấm tâm xoay, hỏi khi rời trang, animation có sẵn chạy + thời lượng khớp máy chủ, đổi thứ tự, ngừng dùng, 390 px, giao diện tối) + 7 phép kiểm gán lại tên khi đổi model (phần còn nợ của 2a).
  **Chưa kiểm**: trình duyệt khác Edge; so từng khung với Unity (Unity chưa làm, giai đoạn 3).
  **Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-14 · WEB-VEHICLE-CRUD (2a) · Thêm phương tiện mới: model GLB, cây bộ phận, gán mảnh 3D (contract.54)

**Đã làm** (nhánh `feature/WEB-VEHICLE-CRUD-2a`; nhận xét hội đồng 12/12 điểm 2; plan `_handoff/Plan_CRUD_PhuongTien_Muc2.md` giai đoạn 2a; Backend #265):

- W-04: nút Thêm phương tiện (tên → mã tự gợi ý, loại có thể thêm mới, file GLB tải kèm), nhãn Bản nháp, ảnh đại diện, nhóm tab theo loại, xoá bản nháp.
- Màn soạn `/portal/vehicles/:id`: cây bộ phận kéo thả hoặc 4 nút (lên, xuống, ra, vào) + phím mũi tên; khung 3D kéo xoay, bấm chọn mảnh, tô mảnh đã gán, ẩn mảnh đã gán, phóng tới phần đang chọn; cột phải là mảnh chưa gán (có ô tìm) hoặc chi tiết bộ phận. Tạo bộ phận từ mảnh vừa bấm.
- Các bản model: tải bản mới, gán lại mảnh đã đổi tên, chuyển, xoá. Ảnh đại diện tự chụp khi mở model lần đầu.
- Đưa vào sử dụng chỉ bật khi đủ; "Còn thiếu N" bấm vào từng mục tới đúng chỗ.
- Khác plan: màn dưới 1024 px vẫn soạn được (xếp dọc) thay vì chỉ xem.
  **Lỗi tự tìm khi thử**: bấm nhanh hai mảnh liền nhau mất một lần bấm (tính từ dữ liệu của lần vẽ trước); `cancelQueries` với `revert: false` đưa truy vấn sang trạng thái lỗi làm màn soạn dựng lại. Đã sửa cả hai.
  **Kiểm tra**: typecheck, lint, build sạch; Edge headless + Backend thật trên bản sao CSDL, 30 phép kiểm: tạo, từ chối WebP, gán mảnh (bấm nhanh 8 điểm), kéo xoay không gán nhầm, xếp cây bằng nút và kéo thả, hỏi trước khi bỏ chữ chưa lưu, đưa vào sử dụng, đổi model, F16D 538 mảnh / 29 MB hiện sau 8,6 giây (vẽ bằng phần mềm), giao diện tối, 390 px; bộ lọc Bài tập không lẫn phương tiện mới. Chưa thử: phần gán lại mảnh đã đổi tên trên giao diện (API đã thử ở Backend), trình duyệt khác Edge.
  **Còn lại**: 2b soạn và chạy thử hoạt động.
  **Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-12-14 · WEB-UI · Ô ngày dd/mm/yyyy có lịch riêng

**Đã làm** (nhánh `feature/WEB-UI-o-ngay`; Duy 14/12: làm luôn ô ngày sau ô chọn): `components/ui/date-input` (`DateInput`: `value` "yyyy-mm-dd", `onValueChange`) thay `<input type="date">` — ô gốc hiện theo ngôn ngữ trình duyệt (mm/dd/yyyy). Gõ tay (`14/12/2026`, `1-2-2026`, `14122026`) hoặc chọn trên lịch (tuần từ thứ Hai, phím mũi tên / Home / End / PageUp / PageDown, Hôm nay, Xoá ngày); ngày không có thật hoặc gõ dở thì rời ô về giá trị đang có. Đổi ở W-12, W-14, hộp khoá học, hộp tải giáo trình. Thêm `@radix-ui/react-popover`; ghim `@radix-ui/react-focus-scope` 1.3.4 để lịch trong hộp thoại giữ được con trỏ.
**Kiểm tra**: typecheck, lint, build sạch. API mock + Edge chạy ẩn 16/16: gõ tay → URL, 31/02 bị bỏ, bàn phím, chuột, xoá, khoảng ngược báo lỗi, trong hộp thoại Esc chỉ đóng lịch, tạo khoá gửi đúng `yyyy-mm-dd`; 390 px không cuộn ngang; giao diện tối. Form tạo tài khoản ở 390 px (còn nợ của mục dưới): chọn vai trò gửi đúng.
**Chưa kiểm**: với Backend thật; hộp tải giáo trình (cần nạp PDF).
**Ảnh hưởng Agent-Rules**: 01 §2, 03.

### 2026-12-14 · WEB-UI · Ô chọn có giao diện riêng, tab Hoàn thành bỏ chọn loại

**Đã làm** (nhánh `feature/WEB-UI-o-chon-hoan-thanh`; Duy 14/12: "các field lọc xấu quá", "điều kiện hoàn thành đang vô nghĩa", "chỗ nào có cái đó cũng fix hết"):

- `components/ui/native-select` giữ API của `<select>` (option / optgroup, value / defaultValue, onChange, register của react-hook-form) nhưng vẽ bằng Radix Select (`@radix-ui/react-select`): danh sách bo tròn, tích ở mục đang chọn, nhóm có tiêu đề, cuộn khi dài, sáng / tối theo token Portal — mọi ô chọn của Portal đổi theo, không sửa chỗ dùng. Một `<select>` ẩn giữ giá trị thật; chọn thì đặt giá trị + phát sự kiện change. `package.json` ghim `@radix-ui/react-dismissable-layer` 1.2.4 (overrides): hai bản khác nhau làm Esc trong ô chọn đóng luôn hộp thoại.
- W-08 tab Hoàn thành: "Hoàn thành mọi bước của kịch bản" luôn có + 2 điều kiện bật / tắt "Dừng hẳn, gài phanh tay khi kết thúc" (giai đoạn mới bật sẵn), "Không quá thời gian cả bài"; mỗi cái có lời nhắc. Bản mô phỏng chấm "Đúng thứ tự / Đi đúng tuyến / Dừng đúng vị trí cuối" như nhau (bài học xong) nên gộp về một (`normalizeConditions`, chạy khi hiện và khi lưu). Backend / Unity không đổi.
  **Kiểm tra**: typecheck, lint sạch. Backend develop + trình duyệt (`AGVS.CT-Duy`): ô lọc W-07, ô Xe + Nhóm bài trong hộp thêm giai đoạn (Esc chỉ đóng danh sách), ô có nhóm W-12 (lọc đổi URL), hộp sửa thời tiết W-06 (register: Trời quang khoá Cường độ), giao diện tối; tab Hoàn thành bật / tắt.
  **Chưa kiểm**: 390 px; form tạo tài khoản (chỉ Admin).
  **Ảnh hưởng Agent-Rules**: 01 §2 (Radix Select), 03.

### 2026-12-14 · WEB-COURSES · Khoá học, báo cáo khoá, lớp chọn khoá (contract.53)

**Đã làm** (nhánh `feature/WEB-COURSES-khoa-hoc`; nhận xét hội đồng 12/12 điểm 5 + 6; Duy 14/12: chỉ Training Manager quản lý khoá; Backend PR #264):

- Feature `courses`: trang Khoá học W-17 (menu Đào tạo, Training Manager + giảng viên) — lưới thẻ khoá (mã, tên, số lớp, học viên, thời gian, trạng thái), lọc trạng thái; Training Manager có Tạo khoá học / Sửa (`CourseDialog`: mã, tên, mô tả, ngày bắt đầu / kết thúc; trùng mã / tên báo ở ô), Kết thúc / Mở lại (hộp xác nhận).
- Chi tiết khoá = báo cáo tổng kết: 4 ô số (lớp + bài giao, học viên + đạt hết bài, tỉ lệ đạt trên lượt giao, điểm trung bình) + bảng từng lớp (giảng viên, học viên, bài giao, đã làm, đạt, điểm TB, đạt hết bài; bấm tên lớp mở W-11). Giảng viên chỉ thấy lớp của mình.
- Lớp: P-11 bắt buộc chọn khoá đang mở (khoá đã kết thúc không chọn được, chọn sẵn khoá đang lọc); W-10 lọc theo khoá, thẻ ghi mã khoá; W-11 chip khoá mở báo cáo khoá.
- `Stat` của portal xuất ra để dùng lại; `gen:api` theo contract.53.
  **Kiểm tra**: `npm run typecheck`, `lint`, `prettier --check` sạch (Web không có bộ test). Xem trên trình duyệt với Backend #264 + CSDL dev: danh sách khoá, tạo khoá K90 (chuyển sang trang báo cáo, đã xoá sau), báo cáo Khoá chung 27 lớp đủ số liệu, hộp Tạo lớp có ô chọn khoá, hàng lọc theo khoá ở W-10.
  **Ảnh hưởng Agent-Rules**: 01 (feature `courses`), 03.

### 2026-12-13 · WEB-WEIGHTS · Trọng số giai đoạn + hệ số nhóm lỗi (contract.52)

**Đã làm** (nhánh `feature/WEB-WEIGHTS`; đi cùng Backend #263; nhận xét hội đồng 12/12, Duy 13/12 chọn hướng: Training Manager đặt khung, người soạn chọn trong khung, gắn vào phiên bản bài): `gen:api` theo contract.52.

- W-06 tab Quy tắc chấm điểm: khối **Hệ số nhóm lỗi** (An toàn, Quy trình, Kỹ năng lái, Thời gian; 0,5 – 2, bước 0,1, nhận dấu phẩy) và **Trọng số giai đoạn** (mặc định / tối thiểu / tối đa, 1 – 10); mỗi loại lỗi ghi nhóm. Lưu hệ số thì Backend đưa mọi bài định sẵn lên phiên bản mới (~20 giây): lời gọi này timeout 120 giây, có dòng báo đang chạy, xong làm mới danh sách bài.
- W-08 bảng chỉnh giai đoạn: nhóm **Trọng số trong điểm bài** (ô số trong khoảng của W-06, ngoài khoảng vào danh sách vấn đề). Giai đoạn mới lấy trọng số mặc định. Tab Quy tắc: mức độ theo điểm trừ thật (đã nhân hệ số nhóm), ghi "→ thật −15" khi khác điểm trừ gốc; bản đã lưu dùng `weightedPenalty` Backend trả.
- W-13: cột **Trọng số** ở bảng Điểm từng giai đoạn (bài từ 2 giai đoạn); ghi chú điểm tính trung bình có trọng số ("Trung bình có trọng số N giai đoạn" khi có trọng số khác 1); dòng hệ số nhóm lỗi của bài dưới Dòng thời gian lỗi khi khác 1.
  **Kiểm tra**: lint 0 warning, `tsc -b`, build, prettier sạch. Backend local nhánh #263, `AGVS.CT-Duy`: W-06 nhập 2,5 → "Hệ số phải từ 0,5 đến 2, bước 0,1."; lưu An toàn 1,5 và trọng số tối đa 3 → 200; W-08 (bản sao EX03-F16D) ô Trọng số "Từ 1 đến 3", nhập 4 → 1 vấn đề, nhập 2 → Lưu nháp 200; tab Quy tắc Quá tốc độ 10 "→ thật −15", Rất nặng; W-13 phiên cũ cột ×1, ghi chú "Trung bình 5 giai đoạn"; 375 px W-06 không cuộn ngang; đã trả hệ số về mặc định.
  **Chưa kiểm**: W-13 với phiên chấm theo trọng số khác 1 (CSDL dev chưa có phiên như vậy — cần Unity nộp).
  **Ảnh hưởng Agent-Rules**: 01 §8 (trọng số); 03.

### 2026-12-12 · WEB-CLASS-PROGRESS · W-11 tab Tiến độ: học viên × bài giao (contract.51)

**Đã làm** (nhánh `feature/WEB-CLASS-PROGRESS`; đi cùng Backend #262; nhận xét hội đồng 12/12: giảng viên chưa thấy học viên đã làm những bài nào, tổng bao nhiêu): `gen:api` theo contract.51. W-11 thêm tab thứ ba **Tiến độ** (`?tab=progress`, `ProgressPanel`, `useClassProgress` = `GET /classes/{id}/progress`): mỗi học viên một dòng — đã làm / số bài giao · số đạt, lần làm gần nhất, điểm trung bình, số bài tự học / tự luyện ngoài lớp; mỗi bài giao một cột (tên, phiên bản, số người đã làm / đạt). Ô là điểm theo cách tính của bài giao, xanh đạt / đỏ chưa đạt / — chưa làm, ×N số lượt, "trễ"; bấm ô mở lượt tính điểm ở W-13. Dòng tóm tắt: số học viên, bài giao, người đã làm ít nhất một bài, người làm đủ. Dải tab lớp xuống dòng khi màn hẹp.
**Kiểm tra**: lint 0 warning, format, build sạch. Backend local (develop + #262, dữ liệu demo), `AGVS.TM-Hoang`, lớp K18-B: 18 học viên × 4 bài, số khớp API; bấm ô "Chưa đạt · 2 lượt" mở đúng phiên W-13 (lượt điểm cao nhất); 1440 px bảng cuộn ngang trong thẻ, trang không tràn; 390 px không cuộn ngang, 3 tab xuống dòng.
**Ảnh hưởng Agent-Rules**: 01 §4 (feature classes: 3 tab); 03.

### 2026-12-11 · WEB-RESULTS · Tỉ lệ đạt theo bài xếp giảm dần từ 100% về 0%

**Đã làm** (nhánh `fix/WEB-RESULTS-ti-le-dat-giam-dan`; Duy 11/12: thẻ Tỉ lệ đạt theo bài ở W-12 xếp thấp nhất trước làm 6 dòng đầu bị chiếm bởi các bài chưa có người đạt 0%): sửa `SummaryTiles` sắp xếp `passRateByExercise` giảm dần theo `passRate` (`b.passRate - a.passRate`, bằng nhau giữ thứ tự tên bài tiếng Việt) và đổi nhãn phụ `hint` từ `"Thấp nhất trước"` sang `"Cao nhất trước"`.
**Kiểm tra**: `npm run lint` (0 lỗi, 0 warning), `npm run format:check`, `npm run build` sạch.
**Ảnh hưởng Agent-Rules**: 01 §4 (mô tả khối tổng hợp W-12), 03.

### 2026-12-11 · WEB-EDITOR · W-08 hết báo đỏ ngay khi chỉnh lại thông số hợp lệ

**Đã làm** (nhánh `fix/WEB-EDITOR-xoa-loi-khi-sua`; Duy 11/12: chỉnh Ngưỡng đạt / Tốc độ tối đa đã "Đủ điều kiện nộp" nhưng ô số liệu vẫn báo đỏ cũ): tách state lỗi ở `ExerciseEditorPage` thành `revealedErrors` (tập các trường đã lộ lỗi Portal, luôn lấy câu lỗi trực tiếp từ `liveErrors` nên sửa hợp lệ là mất đỏ ngay và sửa sang lỗi khác thì đổi đúng câu) + `serverErrors` (lỗi máy chủ / nhắc riêng như `DUPLICATE`, `STAGES_VEHICLE_MISMATCH`, `VALIDATION_FAILED`, `validateVersion.problems`, `onPickVehicle` — tự xoá khi sửa đúng trường đó, kèm lọc vấn đề cũ trong `validation`). Sửa thêm `NumberField` không hiện chuỗi `"NaN"` khi mở lại ô số vừa xoá trắng, và chấm đỏ tab Quy tắc / Hoàn thành ở `StageCanvas` cho trường hợp thiếu toàn bộ quy tắc / điều kiện hoàn thành (`stages.<i>.rules`, `stages.<i>.completionConditions`).
**Kiểm tra**: `npm run lint` (0 lỗi, 0 warning), `npm run format:check`, `npm run build` sạch; kiểm tra trên trình duyệt với mock API vai trò `INSTRUCTOR` (kịch bản 3 giai đoạn F16D 17 phút / 25 km/h): nhập sai Thời gian / Ngưỡng đạt / Tốc độ tối đa → bấm Nộp duyệt hiện đủ 3 dòng đỏ → sửa 17 phút / 67 điểm / 18 km/h thì từng dòng đỏ biến mất ngay và chip hiện "Đủ điều kiện nộp"; kiểm tra lỗi trùng tên `DUPLICATE` tự biến mất khi sửa tên bài; xoá trắng rồi mở lại ô số không hiện `"NaN"`; 0 lỗi Console ở 1440×900 và 390×844.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-10 · WEB-EX-VX · Số phiên bản ghi dạng "v2"

**Đã làm** (nhánh `feature/WEB-EX-nhan-vx`; Duy 10/12: không ghi chữ "Phiên bản", ghi "vN"): W-07 ("EX-0001 · v2 · đang giao được v1"), W-08 (dòng trên tên bài, câu đang xem / đang xem xét, lý do trả lại), Các phiên bản, P-10 Thay đổi so với bản trước, W-11 danh sách bài đã giao và ô chọn phiên bản ở Giao bài. Nhãn ô "Phiên bản" và nút "Các phiên bản" giữ nguyên.
**Kiểm tra**: eslint, `tsc -b`, prettier sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-10 · WEB-EX-VERSION · Xem phiên bản ở W-07 và W-08 (contract.50)

**Đã làm** (nhánh `feature/WEB-EX-phien-ban`; đi cùng Backend #241; Duy 10/12: xem phiên bản ở danh sách và màn soạn bài): `gen:api` theo contract.50. W-07: dòng mã bài ghi "EX-0001 · Phiên bản 2"; bản mới nhất chưa duyệt mà còn bản đã duyệt thì thêm "· đang giao được bản N". W-08: dòng trên tên bài ghi "Phiên bản N · trạng thái · Các phiên bản"; nút Các phiên bản (`VersionHistory`) mở danh sách mọi phiên bản (mới nhất trên): trạng thái, Hiện hành, Đang xem, ai duyệt / trả lại lúc nào, lý do trả lại. Bấm bản mới nhất về `/:id/edit`, bản cũ mở `/portal/exercises/:id/versions/:versionId` (`ExerciseVersionPage`, chỉ xem, nút Về bản mới nhất, khung lý do trả lại ghi "Lý do trả lại phiên bản N").
**Kiểm tra**: eslint, `tsc -b`, prettier sạch; chạy local (Backend #241 + Web) với EX-0003 (v1 bị trả lại, v2 Sẵn sàng giao, v3 nháp): W-07, Các phiên bản, mở v1 chỉ xem, Về bản mới nhất đều đúng.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-10 · WEB-ASSIGN · Giao bài chọn được phiên bản đã duyệt (contract.49)

**Đã làm** (nhánh `feature/WEB-ASSIGN-phien-ban`; đi cùng Backend #240; Duy 10/12: giao được bản cũ hơn nhưng chỉ bản đã được duyệt): `gen:api` theo contract.49 (`AssignExerciseRequest.versionId`). Hộp thoại "Giao bài cho lớp" có thêm ô "Phiên bản" sau khi chọn bài: liệt kê mọi phiên bản Sẵn sàng giao / Đã đăng của bài (bài của người khác chỉ bản Đã đăng), mới nhất ở trên, ghi "(hiện hành)"; bản bị trả lại / nháp / chờ duyệt / ngừng dùng không hiện. Bản đang giao (OPEN) cho lớp này làm mờ "— đã giao"; mặc định bản hiện hành, nếu đã giao thì bản đã duyệt mới nhất chưa giao. `useAssignExercise` gửi `versionId`. `useAssignableExercises` giữ cả bài mà bản mới nhất đang nháp / chờ duyệt / bị trả lại nhưng còn bản đã duyệt (`currentApprovedVersionId`) — W-12 Kết quả dùng chung nên cũng lọc được các bài này. Lỗi DUPLICATE / EXERCISE_NOT_READY hiện dưới ô Phiên bản.
**Kiểm tra**: eslint, prettier, build sạch. **Chưa kiểm** trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-09 · WEB-CONTENT-PUSH · W-04 bỏ Hãng / Hướng dẫn, thêm chữ Tổng quan 5 mục (contract.46)

**Đã làm** (nhánh `feature/WEB-CONTENT-PUSH`; đi cùng Backend #229; Duy 09/12: Hãng sản xuất / hướng dẫn bỏ khỏi Web, chữ Tổng quan sửa được ở cả 5 xe / thiết bị, sửa trên Web thì Unity cập nhật liền): `gen:api` theo contract.46. `VehicleInfoForm`: bỏ ô Hãng sản xuất và Hướng dẫn vận hành (gửi lại giá trị đang có để không xoá), thêm mục "Tổng quan" 5 ô (Tác dụng, Vị trí & nhận dạng, Cách sử dụng, Kiểm tra trước ca, Lưu ý an toàn; tối đa 1000 ký tự, trống = bản mô phỏng dùng chữ có sẵn) cho cả xe và thiết bị. Thông báo lưu: "Bản mô phỏng đang mở sẽ cập nhật ngay."
**Kiểm tra**: eslint, `tsc -b`, build sạch. **Chưa kiểm** trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-09 · WEB-CRITICAL-TYPES · Nhãn 7 loại lỗi Nguy hiểm riêng, khoá ở W-06 (contract.45)

**Đã làm** (nhánh `feature/WEB-CRITICAL-TYPES` tách từ `fix/WEB-CRITICAL-loi-o-diem-tru` — merge sau #151; đi cùng Backend #227): `gen:api` theo contract.45. `MISTAKE_LABELS` thêm Gãy cần / góc kéo vượt giới hạn, Gập đoàn moóc, Đi dưới thân / cánh tàu bay, Chạy khi chốt móc chưa cài, Đỗ sai chỗ không chỉnh lại, Rời ghế khi máy còn nổ, Thao tác nguy hiểm (W-06, W-08, W-12, W-13 dùng chung). `ALWAYS_CRITICAL` (khớp Backend `AlwaysCriticalRules`): tab Quy tắc chấm điểm và Điểm trừ theo kịch bản khoá ô Nguy hiểm + điểm trừ 100 cho các loại này (trước chỉ va chạm tàu bay / người).
**Kiểm tra**: eslint, `tsc -b` sạch. **Chưa kiểm** trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-09 · WEB-CRITICAL (sửa) · Bỏ tích Nguy hiểm không còn báo lỗi sai, lỗi ô điểm trừ chỉ tô viền

**Đã làm** (nhánh `fix/WEB-CRITICAL-loi-o-diem-tru`; Duy 09/12: bật tắt dấu tích làm lệch hàng, chỉ cần viền ô): W-06 tab Quy tắc chấm điểm — bỏ tích Nguy hiểm trả 3 số cũ rồi mới kiểm cả dòng (trước kiểm từng ô nên ô Mặc định bị so với Tối thiểu / Tối đa còn 100, hiện "Mặc định phải nằm giữa…"). Lỗi ô điểm trừ chỉ tô viền đỏ, câu lỗi ở tooltip và cho trình đọc màn hình — không còn dòng chữ dưới ô đẩy lệch hàng.
**Kiểm tra**: eslint, `tsc -b` sạch. **Chưa kiểm** trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-09 · WEB-MA-BAI-HOC · Mã bài học hiện Tractor-xx / Pushback-xx

**Đã làm** (nhánh `feature/WEB-MA-BAI-HOC-pushback-tractor`; Duy 09/12: trang Bài tập còn ghi S-xx): mã bài học (mã = mã kịch bản `S01-F4D-…`) hiện qua `scenarioDisplayCode` ở W-07 (danh sách, thông báo xoá), đầu trang soạn bài / duyệt bài, panel tham chiếu, W-02 bài tập của tôi, hộp xoá giai đoạn, hộp ngừng dùng kịch bản. Bài luyện tập / tự soạn (EX…) giữ nguyên.
**Kiểm tra**: eslint, `tsc -b` sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-09 · WEB-CRITICAL · Tích Nguy hiểm thì điểm trừ thành 100 / 100 / 100

**Đã làm** (nhánh `feature/WEB-CRITICAL-diem-tru-100`, đi cùng Backend PR #224; Duy 09/12): W-06 tab Quy tắc chấm điểm — tích ô Nguy hiểm thì ba ô Mặc định / Tối thiểu / Tối đa tự đổi thành 100 và khoá (chỉ đọc); bỏ tích thì trả lại số trước đó (trong lần sửa đang mở). Backend cũng ép 100 khi lưu.
**Kiểm tra**: eslint, `tsc -b` sạch. **Chưa kiểm** trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-08 · WEB-LANDING-V5 · Ảnh Hoạt động mới + đoạn phim, 3 clip đêm bằng F4D, logo to trắng, sửa kính đen model 3D

**Đã làm** (nhánh `feature/WEB-LANDING-V5-anh-video-logo`; Duy 08/12):

- Hoạt động: 4 ảnh mới render trong Unity không HUD (F4D nhà xưởng, F16D nối cần A320, F4D kéo dolly, F4D tới xe băng chuyền); bỏ nhãn "Có / Không chấm điểm"; thêm đoạn phim 10 s dưới 4 thẻ (`ActivitiesReel`: chỉ tải / phát khi hiện trên màn hình, giảm chuyển động thì ảnh tĩnh).
- Điều kiện: 3 clip đêm (quang / mưa / sương mù) quay lại bằng xe F4D trước mũi A320.
- Đầu trang: logo AGVS to hơn (2,25rem), màu trắng thay vàng.
- Model 3D F16D: `unity-materials.mjs` đọc `_AlphaClip`, `_Cutoff`, tiling / offset `_BaseMap`; `build_glb.py` dựng cắt alpha (glTF `alphaMode: MASK`) và Mapping (`KHR_texture_transform`). Kính cửa dưới có logo AGVS, lưới mái, decal cảnh báo, hông xe trước xuất đục → đen; xuất lại `f16d.glb` (6,4 MB, cùng số tam giác). F4D không có vật liệu cắt alpha nên không xuất lại.
  **Kiểm tra**: lint, build; xem trên trình duyệt (xem dưới).
  **Ảnh hưởng Agent-Rules**: 01 §8 (landing: không còn nhãn chấm điểm ở Hoạt động, đoạn phim), 03.

### 2026-12-08 · WEB-SCORE-NOTE · W-13 giải thích điểm bài: lỗi Nguy hiểm 0 điểm, giai đoạn chưa làm tính 0

**Đã làm** (nhánh `feature/WEB-SCORE-NOTE-giai-thich-diem`, đi cùng Backend PR #222 / contract.44; Duy 08/12: BE và FE hiện phần điểm đó cho hợp lí): `gen:api` (`SessionDetail.plannedStages`). W-13 ô Điểm có dòng giải thích — "Lỗi Nguy hiểm ở giai đoạn N: cả bài 0 điểm" (chữ đỏ), "Trung bình N giai đoạn · M giai đoạn chưa làm tính 0", "Rời bài giữa chừng: 0 điểm"; chỉ ghi khi số tính lại khớp điểm máy chủ (phiên chấm theo luật cũ trước contract.43 không có ghi chú sai). Bảng Điểm từng giai đoạn thêm dòng giai đoạn chưa làm (điểm 0, nhãn "Chưa làm") và nhãn "Lỗi Nguy hiểm" cạnh kết quả giai đoạn dính lỗi. `utils/scoreNote` (`scoreNote`, `stageRows`).
**Kiểm tra**: typecheck, lint, build sạch. Chạy `scoreNote` với 4 ví dụ của Lanh — (80, 90, 80) → "Trung bình 3 giai đoạn"; (80, Nguy hiểm, chưa làm) → "Lỗi Nguy hiểm ở giai đoạn 2: cả bài 0 điểm"; (80, 90, chưa làm) = 57 → "… 1 giai đoạn chưa làm tính 0"; phiên luật cũ 95 điểm có lỗi Nguy hiểm → không ghi chú.
**Chưa kiểm**: xem trên trình duyệt với Backend thật (máy không có Postgres / Docker); 390 px.
**Ảnh hưởng Agent-Rules**: 01 §8 (điểm bài tập); 03.

### 2026-12-08 · WEB-OUT-OF-BOUNDS · Nhãn lỗi "Ra ngoài khu vực hoạt động" (contract.42)

**Đã làm** (nhánh `feature/WEB-OUT-OF-BOUNDS-nhan-loi`; Thái An 08/12, Backend PR #217): sinh lại `api.ts` từ openapi contract.42 (enum `MistakeType` thêm `OUT_OF_BOUNDS`); `MISTAKE_LABELS` thêm "Ra ngoài khu vực hoạt động". Không thêm vào danh sách gắn được vào giai đoạn (Unity tự ghi ở mọi bài lái, Backend chấm theo mặc định score_rules).
**Kiểm tra**: typecheck, lint, build sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-07 · WEB-SESSION-TIME · W-13 thời gian từng giai đoạn và tổng thời gian, W-12 "Đã làm" khi đang tập

**Đã làm** (nhánh `feature/WEB-SESSION-TIME-thoi-gian-giai-doan`, đi cùng Backend PR #214 / contract.41; Duy 07/12: dữ liệu thời gian Unity phải lên Web, khớp Backend): `gen:api`. W-13: ô "Thời gian làm" = `endedAt − startedAt` (đồng hồ thật, gồm lúc tạm dừng — cùng số với chip "Đã làm" của Unity), ghi "Tối đa N phút" (`timeLimitMin`), vượt thì chữ đỏ; bảng Điểm từng giai đoạn thêm cột Thời gian (`durationSec`, thời gian làm không tính tạm dừng) so với `estimatedMinutes` — quá giờ chữ đỏ "Quá m:ss". Bảng Đang tập (W-12, Tổng quan) thêm cột "Đã làm" (`elapsedSec` của heartbeat gần nhất, 30 giây một lần). Phiên cũ không có số thì "—". `formatDuration` (m:ss, từ 1 giờ h:mm:ss).
**Kiểm tra**: typecheck, eslint, build sạch. Backend local trả đúng số (phiên thử 2 giai đoạn 290 / 291 giây, ước tính 6 phút, tối đa 20 phút).
**Chưa kiểm**: xem trên trình duyệt (phiên này không đăng nhập được Portal bằng công cụ trình duyệt); 390 px.
**Ảnh hưởng Agent-Rules**: 01 §8 (thời gian ước tính); 03.

### 2026-12-07 · WEB-TIME · Thời gian ước tính từng giai đoạn, thời gian cả bài không nhỏ hơn tổng

**Đã làm** (nhánh `feature/WEB-TIME-thoi-gian-uoc-tinh`, đi cùng Backend PR #211 / contract.40; Duy 07/12: mỗi giai đoạn hiện thời gian ước tính, trên cùng là tổng thời gian của bài, người soạn chỉnh được nhưng không nhỏ hơn tổng ước tính): `gen:api`. W-08 sơ đồ giai đoạn: tiêu đề mỗi giai đoạn có viên đồng hồ "N phút" (`Scenario.estimatedMinutes`, gợi ý: quá giờ là lỗi Nặng trừ 10). Ô số liệu "Thời gian cả bài" có dòng "Ước tính N phút" (`NumberStat.note`); `validateEnvironment(…, minTotal)` báo cùng câu Backend khi nhỏ hơn tổng (`estimatedTotal`). Thêm / đổi giai đoạn làm tổng vượt thời gian cả bài thì tự nâng lên bằng tổng (chỉ khi đang soạn; mở bài cũ thiếu giờ thì chỉ báo lỗi). `STAGE_OVERTIME` (Quá thời gian giai đoạn) gắn được vào mọi giai đoạn như TIME_LIMIT (nhãn TIME_LIMIT đổi "Hết thời gian cả bài").
**Kiểm tra**: lint, `tsc -b`, build sạch. Backend thật + Edge ẩn (Playwright) 1440 × 900: EX02-F4D ghi "45 phút · Ước tính 36 phút", sơ đồ có "6 phút", "7 phút"…, không lỗi JS.
**Chưa kiểm**: 390 px; soạn bài mới thêm giai đoạn để xem tự nâng giờ.
**Ảnh hưởng Agent-Rules**: 01 §8 (W-08 thời gian); 03.

### 2026-12-06 · QA-0612 · Tên người tạo dưới tên bài, nút theo người tạo, mã kịch bản như Unity

**Đã làm** (nhánh `fix/QA-0612-quyen-bai-tap`; Duy 06/12; contract.39): trình soạn ghi "Người tạo: …" dưới tên bài (cả khi duyệt). Bài của người khác mở chế độ xem, nút Nộp duyệt thay bằng Nhân bản; W-07 chỉ người tạo thấy Sửa / Đăng bài / Rút bài / Ngừng dùng; duyệt bài của chính mình hiện lời nhắc thay nút Duyệt. Chip "chỗ chưa liền mạch" đổi sang trắng trung tính. Tiêu đề giai đoạn, câu quy tắc, dải xem trước dùng mã hiển thị `Pushback-06` / `Tractor-06` như Unity thay mã `S06-F16D-…`.
**Kiểm tra**: lint, `tsc -b`, prettier sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-06 · DOC · Nhánh mặc định GitHub là main

**Đã làm** (Duy 06/12): nhánh mặc định của repo trên GitHub đổi từ `develop` sang `main` (bản demo). 02 §4: PR task vẫn base `develop` — GitHub chọn sẵn `main` nên phải đổi base (`gh pr create --base develop`); 02 §6: nhánh mặc định là `main`. Đã xoá trên GitHub các nhánh task đã merge.
**Ảnh hưởng Agent-Rules**: 02, 03.

### 2026-12-06 · LANDING · Đầu trang bỏ số liệu nhanh, thay bằng một dòng giới thiệu

**Đã làm** (nhánh `fix/LANDING-mo-ta-he-thong`; Duy 06/12: bỏ "19 kịch bản · 10 bài luyện tập · 6 điều kiện thời tiết", thay bằng một dòng "AGVS Mô phỏng phương tiện mặt đất."): `Hero` bỏ `QUICK_STATS`, thêm đoạn `.system` (vạch nhấn vàng bên trái, chữ phụ, "AGVS" đậm).
**Kiểm tra**: lint, `tsc -b` sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-06 · QA-0612 · Lớp của giảng viên khác chỉ xem, hiện tên giảng viên đứng lớp

**Đã làm** (nhánh `fix/QA-0612-lop-chi-chu-lop-sua`, đi cùng Backend cùng nhánh / contract.37; Duy 06/12: Training Manager xem được mọi lớp nhưng không sửa lớp của người khác, thêm tên giảng viên đứng lớp): `gen:api` (`TrainingClass.instructorName`). W-10: thẻ lớp người khác không có nút Sửa, dòng phụ ghi tên giảng viên. W-11: chỉ người tạo lớp thấy Sửa / Đóng lớp / Kết thúc / Tạo mã mới / Thêm học viên / Xoá khỏi lớp; lớp người khác có nhãn "Chỉ xem · lớp của giảng viên khác"; nhãn "Giảng viên: …" ở mọi lớp.
**Kiểm tra**: prettier, lint, `tsc -b` sạch. Backend chặn ở máy chủ (403), test Backend 390/390. **Chưa kiểm** trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-03 · QA-0312 · Chỉ người tạo lớp thấy nút Giao bài; bài chờ duyệt có nút Xem

**Đã làm** (nhánh `claude/project-thread-aq4mlv`, đi cùng Backend cùng nhánh; Hoàng 03/12):

- W-11 tab Bài đã giao: `AssignmentsPanel canAssign` (lớp có `instructorUsername` = người đăng nhập, không phân biệt hoa thường). Lớp người khác (Training Manager mở) không có Giao bài, Hạn & tuỳ chọn, Huỷ giao; hiện "Chỉ người tạo lớp mới giao bài cho lớp này."; Xem bài, kết quả vẫn dùng được.
- W-07: bài Chờ duyệt đổi nút Sửa thành Xem (icon mắt), khớp `readOnly` của W-08.

**Kiểm tra**: lint, build sạch. Backend thật (nhánh cùng tên, dữ liệu demo), Edge 1440 × 900: `AGVS.CT-Duy` mở K18-B không có nút giao bài, lớp tự tạo có; EX-0004 chờ duyệt hiện Xem, mở ra chế độ chỉ xem; tác giả cũng thấy Xem.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-03 · QA-0312 · Tương phản AA cho nhãn trạng thái, thanh trên cùng không tràn ở 1280 px

**Đã làm** (nhánh `fix/QA-0312-tuong-phan-thanh-tren`; chạy NF-10, NF-30 của Report 5 ngày 03/12 bằng axe-core và Edge / Chrome):

- Nhãn trạng thái chỉ đạt 3 – 3,95:1 (chuẩn AA 4,5:1): `--c-ok`, `--c-error`, `--c-info` dùng chung với landing quá nhạt trên nền nhạt của nhãn. Portal có màu riêng `--p-ok`, `--p-error`, `--p-info` (sáng `#11714b` / `#a82a2a` / `#2a52b8`, tối `#5cd49e` / `#f58a8a` / `#9db9ff`, ≥ 4,9:1), `--color-success / destructive / info` trỏ vào đây.
- `ActiveStatusBadge onInk`: nhãn trên thẻ nền mực (thẻ xe đang chọn W-04) dùng màu chữ trên nền mực. Chữ phụ của tab W-06 bỏ `opacity-70` (2,7:1).
- Thanh trên cùng ở 1280 px: ô tìm 320 px + dải tab ép nút "Soạn bài mới" xuống 3 dòng, nút tài khoản tràn 10 – 36 px. Ô tìm `sm:w-56 2xl:w-80`, nút chính `shrink-0 whitespace-nowrap`, dải tab `min-w-0` cuộn ngang bên trong.

**Kiểm tra**: typecheck, eslint, prettier, build sạch. Bản build production + Backend local: axe-core `color-contrast` 16 màn Portal × sáng / tối → 0 vi phạm (trước 153); Edge + Chrome 1280 px, 15 màn: không cuộn ngang, không lỗi JS (trước 10 màn tràn).
**Ảnh hưởng Agent-Rules**: 01 §8 (token `--p-ok/error/info`); 03.

### 2026-12-03 · QA-0312 · Chạy thử chỉ khi bài đủ điều kiện (cùng kiểm tra với máy chủ)

**Đã làm** (nhánh `fix/QA-0312-chay-thu-du-dieu-kien`; chạy test hệ thống R1-08 của Report 5 ngày 03/12): bài nháp thiếu điều kiện hoàn thành (tạo qua API) thì W-07 ghi "Đang soạn · thiếu 1" nhưng W-08 lại ghi "Đủ điều kiện nộp" và nút Chạy thử vẫn mở Launcher — Web không có kiểm tra này. `validateRules` thêm các mục BR-23 của Backend (`ExerciseService.Completeness`): ≥ 1 điều kiện hoàn thành, ≥ 1 bước bắt buộc, ≥ 1 quy tắc, có quy tắc va chạm tàu bay / người. Chạy thử gọi `POST /exercise-versions/{id}/validate` sau khi lưu (như Nộp duyệt): còn vấn đề thì mở danh sách, không mở Launcher.
**Kiểm tra**: typecheck, eslint, prettier sạch; bản build production + Backend local, Edge chạy ẩn: bài thiếu → chip "1 vấn đề", "Giai đoạn 1 · Cần ít nhất một điều kiện hoàn thành", toast "chưa chạy thử được", không gọi `agvs-launcher://`; bài đủ → "Đang mở AGVS Launcher…".
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-02 · FIX-dau-tich · W-06 dấu tích cột Nguy hiểm nằm giữa vòng tròn

**Đã làm** (nhánh `fix/FIX-dau-tich-nguy-hiem`; Nguyễn Quang Lanh, ảnh góp ý "fix dấu tích vào giữa"): tab Quy tắc chấm điểm truyền `size-4` vào `RoundCheck`. Lớp này thu khung ngoài về 16 px trong khi vòng tròn vẫn 20 px, nên dấu tích (canh giữa theo khung) lệch 2 px lên trên, sang trái. Bỏ lớp cỡ (cùng `mt-2`, `accent-primary` không còn tác dụng). Ô đặt trong khung `flex h-10 items-center` cao bằng ô nhập, nên vòng tròn nằm giữa hàng. Chữ "luôn bật" của dòng va chạm tàu bay / người đứng cạnh vòng, không đẩy vòng lệch.
**Kiểm tra**: typecheck, eslint, prettier sạch. Backend thật (develop, CSDL tạm), `AGVS.CT-Duy`, Edge chạy ẩn 1440 × 900: cả 15 dòng tâm dấu tích trùng tâm vòng tròn (lệch 0 px), các vòng cùng cột (x = 1315), tâm vòng ngang tâm ô nhập; giao diện tối cũng vậy; 390 px không cuộn ngang; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-02 · FIX-soan-bai · W-08 đề xuất kịch bản nối tiếp, hộp hỏi lưu không còn lòi nút

**Đã làm** (nhánh `feature/FIX-soan-bai-de-xuat`; Nguyễn Quang Lanh chuyển góp ý của Hoàng):

- Hộp Thêm giai đoạn có nhóm "Đề xuất · nối tiếp giai đoạn N" ở đầu danh sách: kịch bản bắt đầu đúng trạng thái giai đoạn cuối kết thúc (nhãn "Khớp giai đoạn N", ghi cách làm hợp nhất nếu có nhiều nhánh). Không có kịch bản nào khớp thì hiện tối đa 3 kịch bản lệch ít nhất kèm số chỗ lệch, bấm vào xem lệch gì. Bài chưa có giai đoạn thì không có nhóm này.
- `utils/suggestions.suggestNextScenarios` dùng lại `checkContinuity` trên cả chuỗi nên đề xuất không bao giờ trái với chip "chưa liền mạch". Không đề xuất lặp lại kịch bản vừa làm. Nhóm bài lọc ở trình duyệt (trước gọi lại API) để đề xuất vẫn tính trên mọi kịch bản của xe.
- Hộp "Lưu thay đổi trước khi thoát?": ba nút rộng hơn hộp `max-w-md` nên lòi ra ngoài, kéo cột lưới giãn theo làm chữ tràn. `AlertDialogContent` khoá cột `minmax(0,1fr)`, `AlertDialogFooter` tự xuống dòng (mọi hộp xác nhận), riêng hộp này `max-w-xl`.

**Kiểm tra**: typecheck, lint, format, build sạch. Backend thật (develop 0f6844c, CSDL tạm, 31 kịch bản): so đề xuất với `checkContinuity` trên 524 chuỗi 1 – 2 giai đoạn, 7.998 phép so, 0 sai. Trình duyệt: Pushback-01 → 02 → 03 rồi Thêm giai đoạn 4 đề xuất Pushback-04, thêm vào không có cảnh báo; sau Pushback-04 hiện 3 kịch bản gần khớp; lọc nhóm / ô tìm; hộp hỏi lưu ở 1440, 660, 390 px nút và chữ nằm trong hộp (class cũ thì lòi 11 px); ô tìm kịch bản ở 390 px không còn bị ép; giao diện tối.
**Ảnh hưởng Agent-Rules**: 01 §8 (đề xuất kịch bản); 03.

### 2026-12-01 · FIX-nhat-ky-chi-tiet · W-14 hộp Chi tiết hiện chữ, không hiện JSON

**Đã làm** (nhánh `fix/FIX-nhat-ky-chi-tiet`; Nguyễn Quang Lanh, ảnh góp ý "Chỗ này không nên hiện file json ở đây"): `AuditDetailDialog` thay khối `<pre>` JSON bằng danh sách Thời điểm, Người thực hiện (vai trò), Đối tượng (tên tài khoản thay id) và các dòng dữ liệu đã ghi. `utils/auditDetail` dịch mọi trường Backend ghi ở `audit.Record` (đọc AGVS-Backend 0f6844c): vai trò, trạng thái, ứng dụng, dung lượng, loại lỗi, vùng tốc độ, mã kịch bản hiển thị, cách tính điểm, bộ lọc xuất file. Khoá lạ vẫn hiện (tách từ), không mất dữ liệu. Thêm tên "Tải lên giáo trình" (`MANUAL_UPLOADED`), đối tượng "Giáo trình". File CSV không đổi. Bổ sung 02/12: `actionLabel` dùng cả ở Tổng quan Admin (Tải lên giáo trình trước hiện trống), bộ lọc Hành động có Tải lên giáo trình; các dòng xếp thứ tự cố định vì cột `detail` là jsonb.
**Quyết định**: không hiện id kỹ thuật trên màn hình (cần thì xem CSV). Tên tài khoản tra trong 100 tài khoản đầu đã tải cho bộ lọc, không có thì lấy tên trong bản ghi.
**Kiểm tra**: typecheck, lint, build sạch. Vite + API giả (dữ liệu dựng theo từng lời gọi `audit.Record`): mở 43 bản ghi đủ mọi hành động, không hộp nào còn JSON / id.
Backend thật (develop 0f6844c, CSDL tạm, dữ liệu demo): 931 bản ghi không còn JSON / id / dòng trống.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-01 · FIX-thu-tu-kich-ban · Danh sách kịch bản và bài tập xếp như Unity

**Đã làm** (nhánh `feature/FIX-thu-tu-kich-ban`; Duy 01/12: Unity S-09 xếp theo số kịch bản, đồng bộ Web, cả mã bài): `compareScenarioCodes`, `compareVehicleCodes` (`shared/utils/scenarioCode.ts`) — F4D trước F16D (so chữ thường "F16D" < "F4D"), mỗi xe theo số. Áp ở W-05 Kịch bản, W-06 tab Điểm trừ theo kịch bản (cả danh sách xe), W-08 chọn kịch bản. W-07 Bài tập mặc định `sort=code` (Backend `feature/FIX-thu-tu-ma-bai`: bài học → định sẵn → tự soạn, F4D trước F16D, theo số).
**Kiểm tra**: `npm run typecheck`, `npm run lint` sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-29 · MA-HIEN-THI · Mã kịch bản Pushback-nn / Tractor-nn thống nhất với bản mô phỏng

**Đã làm** (nhánh `feature/MA-hien-thi-pushback-tractor`; Duy 29/11: thống nhất mã kịch bản trên Web và Unity — F16D Pushback-01, Pushback-02…, F4D Tractor-01, Tractor-02…): `shared/utils/scenarioCode.scenarioDisplayCode` đổi mã Backend `S07-F16D-…` → `Pushback-07`, `S07-F4D-…` → `Tractor-07` (mã khác giữ nguyên). Dùng ở W-05 danh sách / trang kịch bản, hộp thêm giai đoạn (tìm được theo cả hai mã), thẻ / sơ đồ giai đoạn W-08, tham chiếu giáo trình, W-06 điểm trừ theo kịch bản, W-02 phiên gần đây, Đang tập, W-13 (tiêu đề, bảng giai đoạn, nút giai đoạn trên bản đồ), landing mục Phương tiện. Chỉ đổi chữ hiển thị — mã Backend vẫn là khoá gửi API, tra hoạt cảnh, bản đồ. Unity đổi cùng lúc (UVC).
**Kiểm tra**: typecheck, lint, build sạch.
**Chưa kiểm**: xem trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 01 §6 (mã hiển thị), 03.

### 2026-11-29 · GĐ7 · Hoạt cảnh xem trước + bản đồ sân đỗ cho T-15 – T-18

**Đã làm** (nhánh `feature/GD7-moc-hang-gpu-media`; Unity nhánh GD7 moóc hàng / moóc GPU): xuất lại `lesson-previews.json` — thêm 4 khoá `S15-F4D` … `S18-F4D` (nối moóc hàng ra băng chuyền, trả moóc hàng về bãi, nối moóc GPU ra tàu bay, tháo GPU về bãi), khoá cũ không đổi. Chạy `tools/apron-maps`: thêm 4 bản đồ `Apron_S15_F4D_CargoOut`, `Apron_S16_F4D_CargoBack`, `Apron_S17_F4D_GpuOut`, `Apron_S18_F4D_GpuBack` (31 bản đồ, 44 bài); ảnh cũ chỉ lệch pixel khi chụp lại nên giữ bản cũ. Backend #192 thêm kịch bản #28 – #31.
**Kiểm tra**: so JSON với bản trước: 4 khoá mới, 0 khoá đổi / mất; vùng phủ bản đồ cũ không đổi; lint sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-29 · GĐ6 · Bản đồ sân đỗ W-13 cho các cảnh nối mới

**Đã làm** (nhánh `feature/GD6-B2-ban-do-ke-noi` từ develop; Unity develop cs:575): chạy lại `tools/apron-maps` — 27 bản đồ, 40 bài (trước 19 bản đồ). Thêm 8 cảnh: G-10 F16D (`Apron_S10_F16D_YardFit`), G-11 F16D (`Apron_S11_F16D_BarTransfer`), G-12 F16D (`Apron_S12_F16D_StowBar`), G-13 (`Apron_S13_F16D_RearRemove`), T-11…T-14 F4D (`Apron_S11_F4D_YardStart`, `Apron_S12_F4D_YardCouple`, `Apron_S13_F4D_UldLeave`, `Apron_S14_F4D_DollyReturn`). `ExportApronMaps.cs` thêm `PlaceAircraftAtStart`: cảnh mà bản mô phỏng dời tàu bay lúc vào bài (điểm xuất phát của kịch bản gắn với tàu bay) thì đặt A320 đúng chỗ đó trước khi chụp — G-13 ở cuối TW-01 (hướng 90°), G-09 ở cuối PB-01 (hướng 270°); trước đây hai bản đồ này vẽ tàu bay ở stand 30. 19 ảnh cũ chụp lại (đổi pixel nhỏ, vùng phủ giữ nguyên).
**Kiểm tra**: xem vùng cắt quanh tàu bay của G-13 và S09 khớp lúc vào bài; lint, build sạch.
**Giới hạn**: một cảnh chỉ một bản đồ — G-06 LÙI hai nhánh dùng hai stand khác nhau nên chỉ đúng với nhánh đặt sẵn trong cảnh.
**Chưa kiểm**: xem W-13 với phiên thật của các bài mới trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 01 (ghi chú công cụ bản đồ), 03.

### 2026-11-28 · GĐ6 · Hoạt cảnh xem trước theo nhánh (G-05 Từ TW-01)

**Đã làm** (nhánh `feature/GD6-B1-preview-theo-nhanh` từ develop; Unity develop cs:573, An cs:570 thêm `LessonPreviewLibrary.BranchKeys` / `ForBranch`): `ExportLessonPreviews.cs` xuất thêm hoạt cảnh riêng theo nhánh, khoá `<mã>|<nhánh>` — hiện có `S05-F16D|Từ TW-01`. `LessonPreview` nhận `branches` (cùng thứ tự `codes`): có khoá theo nhánh thì dùng, không thì hoạt cảnh chung như cũ. Trang soạn bài (W-08) truyền nhánh từng giai đoạn: nhánh tác giả chọn, để trống thì nhánh hệ thống gợi ý (`checkContinuity`).
**Kiểm tra**: so JSON với bản trước: 1 khoá mới, 0 khoá đổi / mất; hình dùng đã có; `tsc` sạch; lint sạch.
**Chưa kiểm**: xem hoạt cảnh trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · GĐ5 · Hoạt cảnh xem trước kịch bản nối G-13 (S13-F16D)

**Đã làm** (nhánh `feature/GD5-G13-preview` tách từ `feature/GD5-T14-preview` — merge sau #113, #114, #115): xuất lại `lesson-previews.json` từ Unity (UVC cs:565) — chỉ thêm khoá `S13-F16D` (kéo tiến xong ở cuối TW-01: tách cần khỏi móc sau, tiến ra điểm tổ bay nhìn thấy, rút cần khỏi càng mũi, cất về móc đuôi). Backend #188 thêm kịch bản #27.
**Kiểm tra**: so JSON với bản trước: 1 khoá mới, 0 khoá đổi / mất; hình dùng đã có.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · GĐ5 · Hoạt cảnh xem trước kịch bản nối T-14 (S14-F4D)

**Đã làm** (nhánh `feature/GD5-T14-preview` tách từ `feature/GD5-T13-preview` — merge sau #113, #114): xuất lại `lesson-previews.json` từ Unity (UVC cs:561) — chỉ thêm khoá `S14-F4D` (kéo dolly vào ô để dolly, tháo, quay đầu về khung trắng trước ô 3). Backend #185 thêm kịch bản #26.
**Kiểm tra**: so JSON với bản trước: 1 khoá mới, 0 khoá đổi / mất; hình dùng đã có; lint sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · GĐ5 · Hoạt cảnh xem trước kịch bản nối T-13 (S13-F4D)

**Đã làm** (nhánh `feature/GD5-T13-preview` tách từ `feature/GD5-T12-preview` — merge sau #113): xuất lại `lesson-previews.json` từ Unity (UVC cs:560) — chỉ thêm khoá `S13-F4D` (dolly cạnh xe nâng ULD, lùi qua hết xe nâng, vòng phải rồi cua trái vào điểm chờ). Backend #184 thêm kịch bản #25.
**Kiểm tra**: so JSON với bản trước: 1 khoá mới, 0 khoá đổi / mất; hình dùng (f4d, dolly, icon-check) đã có; lint sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · GĐ5 · Hoạt cảnh xem trước kịch bản nối T-12 (S12-F4D)

**Đã làm** (nhánh `feature/GD5-T12-preview`; Duy 28/11: tiếp plan bài tập liền mạch GĐ5): xuất lại `public/media/previews/lesson-previews.json` từ Unity (UVC cs:559, `tools/lesson-previews/ExportLessonPreviews.cs`) — chỉ thêm khoá `S12-F4D` (nối dolly đỗ sau ô 3 GSE-A, kéo cua trái ra ô tập kết), các bài khác và hình không đổi. Backend #183 thêm kịch bản #24.
**Kiểm tra**: so JSON với bản trước: 1 khoá mới, 0 khoá đổi / mất; lint sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · GĐ4 · W-13 ghi giai đoạn vào bằng chuyển cảnh

**Đã làm** (nhánh `feature/GD4-nhan-chuyen-canh`, tách từ GĐ3 #107 — merge sau #107; cần Backend GĐ4 / contract.36 — AGVS-Backend #177): `gen:api` theo contract.36. W-13 bảng "Điểm từng giai đoạn" thêm cột "Cách vào" (chỉ khi phiên có từ 2 giai đoạn): "Bắt đầu bài" ở giai đoạn 1, "Nối tiếp", hoặc nhãn viền vàng "Chuyển cảnh" kèm giải thích khi rê chuột (bản mô phỏng đặt lại xe vì không khớp giai đoạn trước, không trừ điểm). Phiên cũ không có `entry` hiện "—".
**Kiểm tra**: typecheck, lint sạch. Backend local nhánh GĐ4 + Edge chạy ẩn (`AGVS.CT-Duy`): học viên nộp phiên EX04-F16D 2 giai đoạn (giai đoạn 2 AUTO_TRANSITION) qua API → W-13 hiện "Bắt đầu bài" / "Chuyển cảnh"; 390 px không cuộn ngang; không lỗi JS.
**Ảnh hưởng Agent-Rules**: 01 §8; 03.

### 2026-11-28 · GĐ3 · W-08 cảnh báo liền mạch giữa các giai đoạn, chọn cách làm của kịch bản

**Đã làm** (nhánh `feature/GD3-canh-bao-lien-mach`, cần Backend GĐ2 / contract.35 — AGVS-Backend #176; Duy 28/11: plan bài tập nhiều giai đoạn liền mạch, giai đoạn 3)

- `gen:api` theo contract.35 (`Scenario.stateVariants`, `ExerciseStageInput.branch`, `StageContinuity`).
- `utils/continuity.ts`: `checkContinuity` chép thuật toán Backend (một nhánh cho mỗi giai đoạn trên cả chuỗi, ít chỗ lệch nhất) và câu chữ (vị trí kèm khoảng cách / lệch hướng, người học, máy, điện, phanh tay, số, móc kéo, bánh đỡ cần, chèn) — báo ngay khi soạn, không phải lưu.
- W-08: chip "N chỗ chưa liền mạch" cạnh "N vấn đề" (cả khi chỉ xem và ở P-10 duyệt bài), bấm một mục mở điều kiện bắt đầu của giai đoạn sau; sơ đồ giai đoạn tô vàng nét nối không khớp + nút cảnh báo giữa nét. Bảng chỉnh giai đoạn có ô "Cách làm" (nhánh TIẾN / LÙI, ĐI / VỀ, LẮP / THÁO…; trống = mô phỏng tự chọn, gợi ý nhánh khớp nhất), chỉ với kịch bản nhiều nhánh.

**Kiểm tra**: lint, build sạch. Backend local nhánh GĐ2 + Edge chạy ẩn (puppeteer, 1440 × 900, `AGVS.TM-Hoang`), bài S05 → S06 (LÙI) → S07-F16D: chip "1 chỗ chưa liền mạch", câu "Móc kéo: giai đoạn 2 kết thúc đã nối tàu bay (móc sau)…" trùng từng chữ với `continuity` Backend trả; nút cảnh báo giữa giai đoạn 2 – 3; ô Cách làm có 2 nhánh; đổi sang TIẾN thì cảnh báo chuyển sang cặp 1 – 2 (cần ở móc sau ↔ móc trước); 390 px không cuộn ngang; không lỗi JS. Đã xoá bài thử.
**Ảnh hưởng Agent-Rules**: 01 §8 (liền mạch giữa các giai đoạn); 03.
**Gợi ý cho người làm tiếp**: merge sau Backend #176. Unity GĐ4 đọc `branch` của stage.

### 2026-11-28 · WEB-ASSIGN · Giao bài có chọn số lần làm, cách tính điểm, cho làm trễ

**Đã làm** (nhánh `feature/WEB-ASSIGN-tuy-chon-giao-bai`, tách từ WEB-TESTRUN #105, cần Backend BE-ASSIGN / contract.34; Duy 28/11: lúc giao bài thêm số lần làm tối thiểu 1, lấy điểm cao nhất hay trung bình, thêm tính năng cần thiết)

- P-12 Giao bài và hộp "Hạn & tuỳ chọn" (thay "Đổi hạn"): khối "Lượt làm và điểm" — Số lần làm tối đa (1 – 20, trống = không giới hạn), Cách tính điểm (Điểm cao nhất · Lượt gần nhất · Trung bình các lượt · Lượt đầu tiên, kèm câu giải thích; 1 lượt thì ghi cách nào cũng như nhau), ô tích "Cho làm sau hạn nộp" (chỉ tác dụng khi có hạn). Đổi cách tính có câu nhắc điểm mọi học viên tính lại. Hạn cũ đã qua mà không đổi vẫn lưu được tuỳ chọn khác.
- W-11 bảng Bài đã giao thêm cột "Số lần · Cách tính điểm" (+ "Không nhận làm trễ"); phần Kết quả của bài giao: cột điểm đặt tên theo cách tính, số lượt "x / tối đa", dòng mô tả ghi tối đa bao nhiêu lần, tính theo cách nào.
- `SCORING_METHODS`, `AssignmentOptions` (classes/types). `gen:api` theo contract.34.
  **Kiểm tra**: typecheck, lint sạch. Backend local nhánh BE-ASSIGN (migration chạy) + trình duyệt, lớp thử: đặt 3 lần · Trung bình các lượt → Lưu → bảng và phần Kết quả hiện đúng ("tối đa 3 lần · tính theo trung bình các lượt"). **Chưa kiểm**: hộp Giao bài mới (cùng khối tuỳ chọn), 390 px.
  **Ảnh hưởng Agent-Rules**: 01 §4 (feature classes); 03.

### 2026-11-28 · WEB-TESTRUN · Bài đang soạn chưa đủ điều kiện thì không chạy thử

**Đã làm** (nhánh `feature/WEB-TESTRUN-dang-soan`, tách từ WEB-EXERCISE #104, cần Backend BE-TESTRUN / contract.33; Duy 28/11 chọn đề xuất không thêm trạng thái): W-07 bản Bản nháp / Bị trả lại có thêm chip "Đang soạn · thiếu N" (cam) hoặc "Sẵn sàng chạy thử" (xanh) theo `draftIssueCount`. W-08 nút "Chạy thử trong mô phỏng": bài còn vấn đề thì mở danh sách vấn đề + toast, không mở Launcher. Unity (U-TESTRUN) làm mờ bài thiếu, ghi lý do theo `testRunIssues`.
**Kiểm tra**: typecheck, lint sạch. **Chưa kiểm** trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · WEB-EXERCISE · Xoá bài nháp, hỏi lưu khi thoát, chưa chọn xe thì nhắc, bấm dòng mở bài

**Đã làm** (nhánh `feature/WEB-EXERCISE-xoa-nhap-hoi-luu`, đi cùng Backend BE-EXERCISE / contract.32; Duy 28/11)

- W-08 hộp Thêm giai đoạn: chưa chọn xe ở tab Thông tin thì không gọi `/scenarios` (trước báo "Chưa lưu được. Thử lại sau ít phút.") mà nhắc chọn xe, nút "Sang tab Thông tin chọn xe" đóng hộp, về tab Thông tin, ô Xe báo đỏ (chọn xe xong thì hết báo). `useScenarios` thêm tuỳ chọn `enabled`.
- W-07: nút Xoá (đỏ) cho bài nháp của chính mình chưa từng duyệt (trạng thái Bản nháp / Bị trả lại, không có bản duyệt), hộp xác nhận nói lượt chạy thử xoá theo, không khôi phục được (`useDeleteExercise` = `DELETE /exercises/{id}`). Bấm cả dòng mở bài (`/:id/edit`); nút thao tác không mở theo.
- W-08: còn thay đổi chưa lưu mà rời trang (nút đóng, menu, Back) thì hỏi: Ở lại · Thoát không lưu · Lưu nháp rồi thoát (`useBlocker`; lưu lỗi thì ở lại, lỗi hiện đúng chỗ); tải lại / đóng tab thì hộp hỏi của trình duyệt. Đổi `/new` → `/:id/edit` sau lần lưu đầu không hỏi.
- W-14: nhãn hành động `EXERCISE_DELETED` "Xoá bài nháp". `gen:api` theo contract.32.

**Kiểm tra**: typecheck, lint sạch. Backend local (nhánh BE-EXERCISE) + trình duyệt, `AGVS.CT-Duy`: bài mới chưa chọn xe → Thêm giai đoạn hiện nhắc, nút đưa về tab Thông tin; gõ tên + chọn F16D rồi đóng → hộp hỏi lưu; Lưu nháp rồi thoát khi chưa có giai đoạn → ở lại, báo "Bài cần ít nhất một stage"; thêm S07-F16D rồi đóng → lưu và về danh sách (EX-0006); bấm dòng mở bài; Xoá → xác nhận → "Đã xoá bài EX-0006.". API: xoá bài người khác 403, bài đã duyệt 422.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · WEB-VEHICLE · Bộ phận chỉ sửa phần chữ; ghi rõ khi nào bản mô phỏng đổi theo

**Đã làm** (nhánh `feature/WEB-VEHICLE-khoa-truong-unity`, đi cùng Backend #172 / contract.31 và Unity U-CONTENT; Duy 28/11: xác định trường nào đổi được, đổi thì Unity đổi theo): P-08 Sửa bộ phận chỉ còn sửa Tên, Vị trí, Chức năng, Cách dùng, Kiểm tra trước ca, Lưu ý an toàn — Mã, Khu vực, Highlight key, Thứ tự hiện chỉ xem (biểu tượng khoá) kèm giải thích (gắn với mô hình 3D, đổi cần phát hành bản mô phỏng mới); bỏ kiểm trùng / cảnh báo highlight key. Mô tả hộp thoại và mục Thông số kỹ thuật (W-04) ghi bản mô phỏng hiện nội dung mới ở lần mở màn tìm hiểu tiếp theo (tải lại khi về Main Menu).
**Kiểm tra**: typecheck, eslint, prettier sạch. **Chưa kiểm** trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · WEB-CLASS (sửa) · Bài đã giao có nút Xem bài

**Đã làm** (nhánh `feature/WEB-CLASS-xem-bai-tap`; Duy 28/11: thêm nút xem chi tiết bài tập, nhảy thẳng tới trang bài tập): W-11 tab Bài đã giao — mỗi dòng có "Xem bài" (cả bài giao đã đóng / huỷ), khung "Kết quả · <bài>" có "Xem bài tập" cạnh Đóng; cả hai mở `/portal/exercises/:id/edit` (tab Thông tin; bài không sửa được thì chỉ xem). Trang bài tập mở phiên bản mới nhất — bài đã sửa sau khi giao thì có thể khác phiên bản đã giao.
**Kiểm tra**: typecheck, eslint, prettier sạch. **Chưa kiểm** trên trình duyệt (phiên này không có công cụ trình duyệt).
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · WEB-CLASS (sửa 2) · Lớp: nút Đóng lớp, "Lưu trữ" đổi thành Kết thúc

**Đã làm** (nhánh `feature/WEB-CLASS-ket-thuc-dong-lop`; Duy 28/11: nút Lưu trữ lớp đổi thành Kết thúc; thêm nút Đóng lớp — không nhận học viên nữa nhưng vẫn giao bài được): W-11 đầu trang có **Đóng lớp** / **Mở lại lớp** (đổi `joiningOpen` qua `PUT /classes/{id}` kèm `rowVersion`, có hộp xác nhận) và **Kết thúc** (thay "Lưu trữ lớp", vẫn `POST /classes/{id}/archive`; hộp xác nhận nói rõ lớp không sửa / thêm học viên / giao bài mới được, kết quả giữ nguyên). Trạng thái ARCHIVED hiện "Đã kết thúc" (W-10, W-11); nhãn tham gia "Đang nhận học viên" / "Đã đóng · không nhận học viên mới". Backend không đổi: `joiningOpen = false` chỉ chặn vào lớp bằng mã, giao bài / thêm học viên bằng tay vẫn được.
**Kiểm tra**: typecheck, eslint, prettier sạch. **Chưa kiểm** trên trình duyệt (phiên này không có công cụ trình duyệt).
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · WEB-RESULTS (phần 3) · Bản đồ W-13 nhỏ lại, toàn màn hình, tô đường theo giai đoạn

**Đã làm** (nhánh `feature/WEB-RESULTS-ban-do-giai-doan`; Duy 28/11: bản đồ to quá, nhỏ lại khoảng 30 %, có nút toàn màn hình; hiện các giai đoạn, bấm hoặc giữ giai đoạn nào thì sáng đường của giai đoạn đó)

- `TrackMap`: khung thường 640 × 300 (trước 640 × 420). Nút Toàn màn hình (Fullscreen API trên khung bản đồ, Esc / nút để thoát) — khung lấy đúng tỉ lệ màn hình, các nút phóng / kéo vẫn dùng được.
- Hàng nút giai đoạn trên bản đồ (bài từ 2 giai đoạn): giữ chuột trên nút thì tô tạm, bấm thì giữ chọn (bấm lại để bỏ); phần đường của giai đoạn tô màu nhấn có viền trắng, phần còn lại mờ đi. Rê chuột hiện khoảng thời gian.
- `utils/stageSpans`: bản ghi phiên không có lúc bắt đầu giai đoạn (Unity chỉ gửi thời điểm bước / lỗi tính từ đầu phiên) nên giai đoạn kết thúc ở bước / lỗi cuối cùng của nó, giai đoạn sau bắt đầu từ đó; giai đoạn cuối tới hết đường chạy, giai đoạn không có mốc thì gộp vào giai đoạn kế.

**Kiểm tra**: typecheck, eslint, prettier sạch. **Chưa kiểm** trên trình duyệt (phiên này không có công cụ trình duyệt).
**Còn lưu ý**: ranh giới giai đoạn là ước lượng; muốn chính xác cần Unity gửi `startedAtSec` mỗi giai đoạn (Unity đã có `StartedAt`) và Backend lưu.

### 2026-11-28 · WEB-MANUAL (sửa 3) · Trang Giáo trình có nút Xem tài liệu

**Đã làm** (nhánh `feature/WEB-MANUAL-xem-tai-lieu`; Duy 28/11: phần Giáo trình nên có nút xem toàn bộ tài liệu): mỗi bản giáo trình đã có PDF có nút "Xem tài liệu" ở cuối dòng — mở cả PDF ở thẻ mới bằng trình xem PDF của trình duyệt (mục lục, tìm, in, tải về). `useOpenManualPdf`: mở thẻ trống ngay lúc bấm rồi mới tải file (mở sau khi chờ tải thì trình duyệt chặn cửa sổ bật lên), file cần Bearer nên tải bằng `http` rồi đưa object URL vào thẻ; đang tải thì nút quay, lỗi thì đóng thẻ trống và báo toast.
**Kiểm tra**: typecheck, eslint, prettier sạch. **Chưa kiểm** trên trình duyệt (phiên này không có công cụ trình duyệt).
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · WEB-EXERCISES · W-07 cột Người soạn

**Đã làm** (nhánh `fix/WEB-EXERCISES-nguoi-soan`; Duy 28/11: biết ai soạn bài, bài của chính mình ghi "(tôi)"): `ExercisesPage` thêm cột "Người soạn" (họ tên `ownerName`, không có thì tên đăng nhập; dòng dưới là tên đăng nhập), thêm "(tôi)" khi `ownerUsername` trùng người đang đăng nhập (không phân biệt hoa thường); ẩn dưới `sm`. `gen:api` theo contract.30 (Backend PR #170: giảng viên chỉ thấy bài mình + bài đã đăng; bài định sẵn thuộc AGVS.CT-Duy).
**Kiểm tra**: typecheck, eslint, prettier sạch. Backend thật (nhánh PR #170) ở 1440 px: AGVS.CT-Duy thấy "Cao Thành Duy (tôi)" ở bài định sẵn; API cho AGVS.TM-Hoang 32 bài = 30 bài đã đăng của CT-Duy + 2 bài của mình.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-28 · WEB-CLASS · Lớp có 2 tab, bài đã giao xem được người giao và nhận xét; W-13 ghi lớp

**Đã làm** (nhánh `feature/WEB-CLASS-tab-bai-giao`, đi cùng Backend #169 / contract.29; Duy 28/11)

- W-11: 2 tab Học viên · Bài đã giao kèm số lượng (`?tab=assignments`). Bài đã giao thêm cột Người giao; bấm một bài mở "Kết quả · <bài>" (`AssignmentResults`, `useAssignmentResults` = `GET /results?classId&exerciseId`): người giao, lúc giao, hạn; mỗi học viên một dòng — kết quả, điểm cao nhất, số lượt (từ lúc lớp giao), nhận xét mới nhất kèm người viết + thời điểm, nút Xem mở lượt có nhận xét.
- W-07: nút Đăng bài, Rút bài, Ngừng dùng có icon như Sửa / Nhân bản.
- W-13: dòng mô tả ghi "Lớp … · giao bởi …" với phiên bài giao; nhận xét ghi "Nhận xét của … · thời điểm".

**Kiểm tra**: typecheck, lint sạch. Backend local nhánh #169: lớp K17 tab Bài đã giao, bài "Làm quen xe F4D" hiện nhận xét "Trần Thị Bình · 13:11 12/10/2026", bấm Xem mở W-13 có "Lớp K17 · … · giao bởi Trần Thị Bình".
**Ảnh hưởng Agent-Rules**: 01 §4 (feature classes); 03.

### 2026-11-27 · WEB-LOGIN · Ô tên đăng nhập không lấy tài khoản thật làm ví dụ

**Đã làm** (nhánh `fix/WEB-LOGIN-an-ten-mau`; Duy 27/11: ô đăng nhập hiện "vd. AGVS.CT-Duy" lộ tài khoản): W-01 gợi ý đổi thành "Nhập tên đăng nhập"; P-07 ví dụ tên tự tạo dùng tên giả (Lê Minh Khoa → AGVS.LM-Khoa).
**Kiểm tra**: typecheck, lint sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-27 · WEB-RESULTS (sửa) · Giảng viên chỉ thấy kết quả bài mình giao

**Đã làm** (nhánh `fix/WEB-RESULTS-giang-vien-chi-bai-giao`, đi cùng Backend #167; Duy 27/11: giảng viên chỉ thấy kết quả học viên lớp mình đã giao bài, Manager thấy hết cả ngoài lớp): W-12 với giảng viên bỏ "Chỉ bài giao qua lớp" và "Tự luyện (ngoài lớp)" ở ô Lớp, mục đầu đổi thành "Tất cả lớp của tôi", bỏ qua `source` trên URL. Training Manager giữ nguyên.
**Kiểm tra**: typecheck, lint sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-27 · WEB-MANUAL (sửa 2) · PDF giáo trình không còn quay mãi "Đang tải"

**Đã làm** (nhánh `fix/WEB-MANUAL-pdf-treo-thu-lai`; Duy 27/11: trang duyệt bài đứng ở "Đang tải giáo trình…"): tải PDF dùng timeout 120 giây (mặc định 15 giây của `http` không đủ cho PDF 12,8 MB khi mạng chậm); `openPdf` quá 30 giây chưa mở xong thì báo lỗi (worker không nạp được, trình duyệt giữ chunk cũ) thay vì quay mãi; khung lỗi có nút Thử lại và nhắc Ctrl + F5.
**Kiểm tra**: typecheck, lint sạch. Bản build production + Backend local: panel tham chiếu ở trang duyệt bài vẽ trang 5-1 M-095. VPS (Duy): PDF M-096 hiện bình thường sau khi tải lại.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-27 · WEB-ATTEMPTS · Kết quả mở lượt điểm cao nhất, chi tiết phiên có các lượt làm

**Đã làm** (nhánh `feature/WEB-ATTEMPTS-cac-luot-lam`, đi cùng Backend BE-ATTEMPTS / contract.28; Duy 27/11): `gen:api`. W-12 bấm dòng / "Xem" mở `bestSessionId` (lượt tính điểm), Backend cũ thì `lastSessionId`. W-13 thêm dải "Các lượt làm" (`AttemptStrip`) khi học viên làm từ 2 lượt: mỗi lượt một viên (lượt thứ mấy, điểm, kết quả, thời gian), cúp ở lượt tính điểm, bóng thoại ở lượt có nhận xét, "mới nhất"; bấm để chuyển lượt — nhận xét gắn từng lượt nên giảng viên thấy lại đúng lượt mình đã nhận xét.
**Kiểm tra**: typecheck, lint sạch. Dữ liệu API local đúng (BE-ATTEMPTS). **Chưa kiểm**: xem giao diện trên trình duyệt.
**Ảnh hưởng Agent-Rules**: 01 §4 (feature results); 03.

### 2026-11-27 · WEB-ASSIGN · Hộp Giao bài không liệt kê bài học quy trình

**Đã làm** (nhánh `fix/WEB-ASSIGN-khong-giao-bai-hoc`; Duy 27/11: chỉ cho giao bài tập, bài học làm xong không hiện trên Web): P-12 Giao bài (`AssignmentsPanel`) bỏ bài `purpose = LEARN` khỏi danh sách chọn — chỉ còn bài luyện tập và bài tự soạn. `useAssignableExercises` giữ nguyên vì W-12 vẫn lọc theo bài học (lượt tự học). Backend cũng chặn (BE-ASSIGN).
**Kiểm tra**: typecheck, lint sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-27 · WEB-MANUAL (sửa) · Worker pdf.js đuôi .js để nginx trả đúng kiểu MIME

**Đã làm** (nhánh `fix/WEB-MANUAL-pdf-worker-js`; Duy 27/11: trên VPS không xem được PDF giáo trình): nginx trên VPS không có kiểu MIME cho `.mjs`, trả worker `pdf.worker.min-*.mjs` dạng `application/octet-stream` nên trình duyệt từ chối nạp module worker ("Failed to load module script"); pdf.js chuyển sang fake worker cũng nạp lại đúng file đó nên báo "Không tải được giáo trình". `vite.config.ts` đổi đuôi tài nguyên `.mjs` thành `.js` khi build (`build.rollupOptions.output.assetFileNames`) — nginx trả `application/javascript`, không phải sửa cấu hình VPS.
**Kiểm tra**: lint, build sạch; `dist/assets/pdf.worker.min-*.js`, chunk `pdf` trỏ đúng tên mới.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-27 · WEB-REVIEW · Duyệt bài xem như soạn bài, có sơ đồ giai đoạn

**Đã làm** (nhánh `feature/WEB-REVIEW-duyet-bai-so-do`, tách từ `feature/WEB-MANUAL-pdf-ban-giao-trinh` — merge sau PR #89; Duy 27/11: phần duyệt bài làm lại, hiện như xem bài tập, có sơ đồ giai đoạn)

- W-09 còn danh sách hàng chờ (phiên bản, tên bài, tác giả, lúc nộp, nút Xem xét). Bấm Xem xét mở `/portal/reviews/:versionId` (`ExerciseReviewPage` trong `ExerciseEditorPage.tsx`, dùng lại `EditorForm` ở chế độ `review`): hàng số liệu, tab Thông tin + Sơ đồ giai đoạn (bấm giai đoạn xem quy tắc chấm, điều kiện hoàn thành), Xem trước bài, Tham chiếu giáo trình — đúng phiên bản chờ duyệt, chỉ xem.
- `ReviewActions` thay Lưu / Nộp ở đầu trang: nút "N thay đổi so với vX" / "Bản đầu tiên" mở danh sách thay đổi, Trả lại mở hộp nhập lý do (≥ 10 ký tự, MSG-51), Duyệt. Xong thì về hàng chờ.
- Bỏ `ReviewPanel`, `VersionView`, `ManualReferences` (tab tham chiếu cũ dạng ảnh).
  **Kiểm tra**: typecheck, lint sạch. Backend local (`AGVS.CT-Duy`): hàng chờ 1 bài, mở xem xét → nút Bản đầu tiên / Trả lại / Duyệt, tab Sơ đồ giai đoạn hiện giai đoạn S06-F4D, Trả lại với lý do "ngan" báo lỗi; chưa bấm Duyệt / Trả lại thật (giữ bài chờ duyệt của dữ liệu demo).
  **Ảnh hưởng Agent-Rules**: 01 §4, §8; 03.

### 2026-11-27 · WEB-MANUAL · Trang Giáo trình tải PDF, xem trang bằng pdf.js, bài tập không gõ tham chiếu

**Đã làm** (nhánh `feature/WEB-MANUAL-pdf-ban-giao-trinh`, đi cùng Backend BE-MANUAL / contract.27; Duy 27/11)

- Trang **Giáo trình** (`/portal/manuals`, Training Manager, nhóm Nội dung mô phỏng): mỗi bản giáo trình một dòng (mã, lần ban hành / sửa đổi, ngày, Mới nhất / Bản cũ, Đã có PDF, số kịch bản theo bản đó). **Tải lên bản giáo trình**: chọn PDF → tiến độ tải lên → máy chủ đọc → xem lại (mã, lần ban hành, số trang, số mục, câu trích tìm thấy, cảnh báo bản mới / thay file) → sửa tên, ngày → lưu.
- Xem trang giáo trình bằng pdf.js (`pdfjs-dist` 6.5.438, Apache-2.0) thay ảnh WebP: tải PDF một lần (cần Bearer), vẽ trang lên canvas theo bề rộng khung, khung tiêu đề và câu trích đè theo toạ độ tỉ lệ như cũ; "Mở PDF" mở thẻ mới tới đúng trang.
- W-08: bỏ ô "Quy trình tham chiếu" — khung "Tham chiếu giáo trình" nói rõ lấy từ kịch bản các giai đoạn. Trang kịch bản ghi "Kịch bản dựng theo <bản giáo trình>". Danh sách bài tập có nhãn "Theo giáo trình cũ" (`outdatedSyllabus`).
  **Kiểm tra**: typecheck, lint, build sạch (worker pdf.js 1,27 MB tách riêng, chỉ tải khi mở giáo trình). Backend local + 2 PDF thật: trang Giáo trình 2 bản (10 / 9 kịch bản), panel tham chiếu S07-F16D vẽ trang 8-20, 8-21 nét, tô câu "8.5.2 Xác định hướng xe đẩy lùi tàu bay" đúng chỗ; instructor vào /portal/manuals bị chặn.
  **Chưa kiểm**: chọn file trong hộp tải lên trên trình duyệt (trình duyệt thử không chọn được file local — đã kiểm cùng luồng bằng API).
  **Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-11-27 · WEB-USERNAME · Tên đăng nhập AGVS.CT-Duy tự tạo, nhận xét chỉ của người giao bài

**Đã làm** (nhánh `feature/WEB-USERNAME-ten-dang-nhap-agvs`, đi cùng Backend `feature/BE-DEMO-tai-khoan-du-lieu` (contract.26); Duy 27/11)

- P-06 Tạo tài khoản: Họ tên lên đầu; ô "Tên đăng nhập (tự tạo)" hiện tên Backend gợi ý (`useUsernameSuggestion`, `hooks/useDebouncedValue`), trùng thì đã có số (`AGVS.CT-Duy2`); nút Sửa để gõ tay, "Dùng tên tự tạo" quay lại. Luật tên nhận `-` (`USERNAME_PATTERN`, `USERNAME_RULE`), gửi đúng chữ hoa (bỏ `toLowerCase`).
- P-07 Import: mô tả "để trống userName thì hệ thống tự tạo", dòng xem trước có chip "tự tạo" (`usernameGenerated`).
- W-13: ô nhận xét chỉ khi `canComment` (phiên bài giao, người xem đã giao bài đó); còn lại hiện nhận xét (nếu có) chỉ đọc kèm lý do.
- Trang đăng nhập: ví dụ tên "vd. AGVS.CT-Duy".
  **Kiểm tra**: typecheck, lint sạch. Backend local (CSDL demo mới): đăng nhập `agvs.admin`; P-06 "Hoàng Nguyễn Thái Bảo" → `AGVS.HNT-Bao`, "Cao Thành Duy" → `AGVS.CT-Duy2`; W-02 Training Manager, W-12 (78 % đạt chung), W-13 đường chạy; `AGVS.TM-Hoang`: phiên bài giao lớp K18-A có ô nhận xét, phiên tự luyện không có.
  **Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-11-27 · WEB-PROFILE · Hồ sơ là trang riêng thay hộp thoại

**Đã làm** (nhánh `feature/WEB-PROFILE-trang-ho-so`; Duy 27/11: phần profile nên có một trang cho chuyên nghiệp thay vì hiện panel)

- Trang `/portal/profile` (`ProfilePage`, feature `auth`) thay hộp thoại `ProfileDialog` (đã xoá). Cột trái: thẻ tài khoản (đầu thẻ mực có chữ viết tắt, họ tên, tên đăng nhập, vai trò; họ tên / tên đăng nhập / email chỉ xem, ghi chú do quản trị viên quản lý) và thẻ Giao diện (sáng / tối). Cột phải: Đổi mật khẩu (giữ nguyên kiểm BR-05, MSG-01 / MSG-24 / MSG-09) và Bảo mật tài khoản (phiên 8 giờ, khoá 15 phút sau 5 lần sai, quên mật khẩu, không dùng chung mật khẩu).
- Thanh bên Hồ sơ là link, sáng khi đang ở trang; menu tài khoản "Hồ sơ của tôi" mở trang, "Đổi mật khẩu" mở `/portal/profile#doi-mat-khau` và cuộn + đặt con trỏ vào khối đổi mật khẩu.
- `mustChangePassword`: `PortalLayout` chuyển mọi màn Portal về trang Hồ sơ (dải MSG-20, ẩn nút về tổng quan và thẻ Giao diện, có Đăng xuất) tới khi đổi xong.

**Kiểm tra**: typecheck, lint sạch. `dev:mock` Edge 1440 × 900: thanh bên Hồ sơ sáng, đủ 4 thẻ; 390 px không cuộn ngang.
**Chưa kiểm**: luồng bắt đổi mật khẩu với Backend thật (Prism trả `mustChangePassword` cố định).
**Ảnh hưởng Agent-Rules**: 01 §7, §8; 03.

### 2026-11-27 · W-ADMIN · Không tạo thêm Quản trị viên; lượt tải Launcher ở tổng quan Admin

**Đã làm**: Hộp "Tạo tài khoản" và "Đổi vai trò" chỉ còn Quản lý đào tạo / Giảng viên / Học viên (`ASSIGNABLE_ROLES`; bộ lọc danh sách vẫn đủ 4 vai trò). Tổng quan Admin thêm ô "Lượt tải Launcher" (`Dashboard.launcherDownloadCount`, dòng phụ: lượt tải bản đang phát hành); ô thứ 5 chiếm cả hàng khi lưới 2 cột. Kiểu API sinh lại theo Backend contract.26 (AGVS-Backend #160).
**Cách test**: `npm run dev:mock` → đăng nhập → Tổng quan: ô Lượt tải Launcher 1.250 · 128 lượt tải bản 1.0.0; Người dùng → Tạo tài khoản: ô Vai trò không có Quản trị viên. `npm run typecheck`, `lint`, `build` qua.
**Phụ thuộc**: Backend #160 merge trước (Backend cũ không có `launcherDownloadCount` → ô hiện "—").

### 2026-11-27 · WEB-RESULTS (phần 2) · Bản đồ theo từng cảnh bài, phóng / kéo bản đồ, khối tổng hợp mới

**Đã làm** (nhánh `feature/WEB-RESULTS-ban-do-theo-bai`; Duy 26 – 27/11: chỗ đánh dấu trên máy có tàu bay mà bản đồ không có; đổi map thì ảnh phải tự đổi; công cụ chụp phải tự nhận diện; bản đồ có viền, kéo to nhỏ, mặc định nhỏ hơn 20 %, nét hơn; khối tổng hợp W-12 khó nhìn):

- **Công cụ chụp bản đồ** `tools/apron-maps`: `ExportApronMaps.cs` chạy trong Unity Editor (RunCommand, không sửa / lưu asset, xong mở lại cảnh cũ) tự nhận diện mọi thứ — cảnh của từng bài từ `ScenarioStates.All`, cảnh con sân đỗ từ `ApronSceneSet`, vùng phủ = vùng / điểm / tuyến của ApronMap + vật thể trong cảnh bài (lề 60 m), điểm xuất phát = vị trí xe (`IDrivableVehicle`) đặt sẵn; mỗi cảnh bài chụp cùng tàu bay / dolly / vật cản của bài (ẩn xe người lái và UI), thêm bản đồ nền `_base`. 6 px/m, 4500 × 2580 px. `build.mjs` đổi PNG → WebP vào `public/media/images/results/maps` (19 ảnh, ~190 KB / ảnh, 3,5 MB) + `apron-maps.json`, xoá ảnh của cảnh không còn. PNG gốc (`tools/apron-maps/out`) không commit. Bỏ ảnh chung `apron-tsn-map.webp` và `APRON_MAP_BOUNDS`.
- **Chọn bản đồ** (`utils/apronMaps.pickApronMap`, `useApronMaps`): theo mã kịch bản giai đoạn đầu (`S07-F16D`), một mã nhiều cảnh (nhánh ĐI / VỀ) thì cảnh có điểm xuất phát gần điểm đầu đường chạy nhất, không tra được thì bản đồ nền.
- **Bản đồ phóng / kéo** (`TrackMap`): khung có viền; nút + / − / về khung ban đầu, Ctrl + lăn chuột phóng quanh con trỏ (như sơ đồ giai đoạn W-08), kéo chuột để di chuyển, bấm đúp về khung đầu; mở ở 80 % khung vừa khít đường chạy; ký hiệu giữ nguyên cỡ khi phóng; góc dưới ghi % phóng.
- **Khối tổng hợp W-12** (`SummaryTiles`): hàng 4 ô số gọn (Học viên, Điểm trung bình, Tỉ lệ đạt chung = trung bình các bài, Bài có kết quả) + 2 thẻ thanh ngang: Tỉ lệ đạt theo bài (thấp nhất trước, thanh xanh ≥ 50 %, cam > 0, đỏ 0 %) và Lỗi hay gặp (thanh theo lỗi nhiều nhất); quá 6 dòng thì "Xem tất cả (N)".
- Unity (UVC): bỏ các bài "Bản 2" (G-01, G-01 có hư hỏng, G-03, G-04) khỏi menu S-09, `ScenarioStates` và hoạt cảnh riêng; cảnh và script giữ lại. Bản đồ xuất lại còn 19 cảnh / 29 bài, nên bài S03 F16D không còn hai cảnh trùng điểm xuất phát.

**Kiểm tra**: typecheck, lint, build sạch. Backend local + DB `agvs_qa`, Edge ẩn 1440 × 900 (`manager`) với đường chạy đẩy lùi + 2 lỗi chèn thử vào phiên S07 (đã xoá sau khi chụp): bản đồ `Apron_S07_Pushback.webp` có tàu bay ở stand 20, bấm Phóng to 2 lần → 196 %, ảnh vẫn nét; W-12 khối tổng hợp 2 thẻ, "Xem tất cả (7)"; 390 px không tràn ngang.
**Ảnh hưởng Agent-Rules**: 01 §4 (feature `results`); 03.

### 2026-11-27 · WEB-EQUIP (sửa) · Ảnh cần kéo AERO 2011067 ở W-04

**Đã làm** (nhánh `fix/WEB-EQUIP-anh-can-aero`): thẻ AERO 2011067 có ảnh tách nền `towbar-aero-front-34.webp` thay biểu tượng cờ-lê. Ảnh trước ra một màu vì lúc chụp batchmode SRP Batcher dùng chung thông số một vật liệu cho cả cần (Unlit thì đúng màu từng bộ phận); chụp lại với SRP Batcher tắt.
**Cách test**: `npm run dev` → Phương tiện ▸ Thiết bị kéo đẩy: thẻ AERO SPECIALTIES 2011067 có ảnh cần vàng, lốp đen, logo AERO.
**Đã kiểm**: typecheck, lint, build.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-27 · WEB-EQUIP · W-04 có tab "Thiết bị kéo đẩy" (cần kéo AERO 2011067, HYDRO, dolly 5 feet)

**Đã làm** (nhánh `feature/WEB-EQUIP-thiet-bi-keo-day`, cần Backend BE-EQUIP / contract.25; Hoàng Nguyễn Thái An: Web chưa có thông tin cần kéo / dolly như Unity):

- `gen:api` theo openapi BE-EQUIP: `VehicleCategory` thêm `TOWBAR`, `DOLLY`; nhãn "Cần kéo đẩy tàu bay", "Dolly hành lý"; `isDrivable`.
- W-04: 2 tab cạnh tiêu đề "Phương tiện (2)" · "Thiết bị kéo đẩy (3)" (`PageHeader.titleAddon`), `?group=equipment`; link cũ `?vehicle=` tự chọn đúng nhóm. Thiết bị dùng cùng form Thông tin (nhãn "Mã / Nhóm / Tên thiết bị"), thông số, tab Bộ phận. Ngừng dùng thiết bị không bị chặn MSG-27 (chỉ đếm xe lái được), câu xác nhận riêng.
- Ảnh tách nền `towbar-hydro-front-34.webp`, `dolly-front-34.webp` (chụp batchmode trong cảnh Tìm hiểu thiết bị của Unity). AERO 2011067 chưa có ảnh: chụp batchmode ra sai màu vật liệu (cả cần một màu) — hiện biểu tượng cờ-lê, chụp lại trong Unity Editor.
- `useVehicles` của feature (W-05, W-06 điểm trừ, W-07, W-08, dashboard) chỉ trả xe lái được.
  **Cách test**: Backend nhánh BE-EQUIP + `npm run dev` → Phương tiện: tab Phương tiện 2 xe, F16D có 6 thông số + 35 bộ phận; bấm "Thiết bị kéo đẩy" → 3 thiết bị, mỗi cái 12 bộ phận + thông số; Ngừng dùng Dolly → được. Kịch bản / Bài tập: bộ lọc xe chỉ F16D, F4D.
  **Đã kiểm**: `typecheck`, `eslint` sạch; chạy `dev:mock` (Prism + proxy trả `/vehicles` đúng dữ liệu BE-EQUIP sinh ra): 2 tab, chọn nhóm, link `?vehicle=` dolly mở nhóm thiết bị, 12 bộ phận, trang Kịch bản không có thiết bị. Chưa chạy với Backend thật (Docker Desktop không khởi động được trên máy).
  **Ảnh hưởng Agent-Rules**: 01 (feature vehicles), 03.

### 2026-11-26 · WEB-RESULTS · Kết quả có cả tự luyện, đường chạy trên bản đồ sân đỗ, xem trước bài

**Đã làm** (nhánh `feature/WEB-RESULTS-tu-luyen-ban-do`, đi cùng Backend `feature/BE-RESULTS-tu-luyen` (contract.24); Duy 26/11):

- Trang đăng nhập: "Về trang giới thiệu" mở landing ở **tab mới** như nút ở thanh bên Portal.
- W-12: mặc định hiện **hết** — bài giao qua lớp và lượt tự luyện ngoài lớp (Học quy trình, Luyện tập); chọn lớp mới thu hẹp. Ô Lớp: "Tất cả (lớp và tự luyện)", "Chỉ bài giao qua lớp", "Tự luyện (ngoài lớp)", rồi nhóm "Theo lớp" (URL `source=CLASS|SELF`, bỏ qua khi đã chọn lớp). Dòng tự luyện: cột Lớp "Tự luyện (ngoài lớp)", dưới tên bài ghi loại. Cột "Xem" + bấm dòng mở phiên gần nhất (`lastSessionId`). `npm run gen:api` theo contract.24.
- W-13 mục Đường chạy: vẽ trên **ảnh sân đỗ TSN** chụp từ trên xuống trong Unity (`public/media/images/results/apron-tsn-map.webp`, 4200 × 2700, 3 px/m, 100 KB; vùng phủ `APRON_MAP_BOUNDS`), khung tự cắt quanh đường chạy (lề 25 m, tối thiểu 120 m, giữ tỉ lệ), đường chạy viền trắng cho nổi; ngoài vùng ảnh thì vẽ nền trơn như cũ. Dưới bản đồ là **chú thích** (xuất phát, kết thúc, đường chạy, 5 mức độ kèm số điểm; SEVERE đổi màu riêng cho khỏi trùng MAJOR). Bên phải là **hoạt cảnh xem trước** của bài (`LessonPreview`, mã kịch bản từng giai đoạn). Phiên không có đường chạy: "Phiên này không có đường chạy…" nhưng vẫn có xem trước. Bấm một lỗi ở Dòng thời gian thì vòng đánh dấu điểm đó trên bản đồ.
  **Kiểm tra**: typecheck, lint, build sạch. Backend nhánh trên + DB `agvs_qa`, Edge ẩn 1440 × 900 (`manager`): W-12 ô Lớp đủ 3 lựa chọn + nhóm lớp, 21 dòng (3 dòng tự luyện); W-13 với đường chạy + 2 lỗi chèn thử vào DB QA (đã xoá sau khi chụp): điểm xuất phát rơi đúng mũi tàu bay ở bãi đỗ, chú thích đếm "Nặng (1)", "Nghiêm trọng (1)", bấm dòng "Lệch tuyến" hiện vòng đánh dấu; 390 px không tràn ngang.
  **Ảnh hưởng Agent-Rules**: 01 §8 (feature `results`); 03.

### 2026-11-26 · WEB-PORTAL (sửa 2) · Tiêu đề tab Portal "AGVS Cổng quản lí"

**Đã làm** (nhánh `fix/WEB-PORTAL-tieu-de-cong-quan-ly`; Duy 26/11: vào từ cổng Portal thì tiêu đề là "AGVS Cổng quản lí"): `usePortalDocumentClass` (gốc chung /login + /portal/*) đặt `document.title` = "AGVS Cổng quản lí", rời Portal trong cùng tab thì trả tiêu đề landing. `index.html` có đoạn script nhỏ đặt sẵn tiêu đề này khi đường dẫn là `/portal…` hoặc `/login` — tab đúng tên ngay cả lúc JS còn đang tải (lần đầu sau mỗi lần triển khai có thể lâu). Landing giữ "AGVS Mô phỏng phương tiện mặt đất sân bay".
**Kiểm tra**: typecheck, lint, build sạch. Edge (Vite dev): landing → tiêu đề mô phỏng; `/login` trước khi JS chạy (chặn file JS) và sau khi chạy → "AGVS Cổng quản lí"; bấm "Về trang giới thiệu" → tiêu đề landing.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-26 · WEB-PORTAL (sửa) · Nút về landing trong Portal mở tab mới; tiêu đề trang bỏ dấu gạch

**Đã làm** (nhánh `fix/WEB-PORTAL-tab-moi-tieu-de`; Duy 26/11: vào Portal bấm Trang chủ thì không quay lại được — landing đã bỏ nút Portal): mục "Trang chủ" ở thanh bên Portal đổi thành "Trang giới thiệu" kèm biểu tượng mở ngoài, mở landing ở **tab mới** (`target="_blank"`, `rel="noopener noreferrer"`) — tab Portal và phiên đăng nhập giữ nguyên, đóng tab là quay lại. Tiêu đề tab trình duyệt "AGVS — Mô phỏng…" bỏ dấu gạch thành "AGVS Mô phỏng phương tiện mặt đất sân bay"; mô tả trang cũng bỏ dấu gạch.
**Kiểm tra**: typecheck, lint, build sạch. Backend local + Edge 1440 × 900 (`manager`): tiêu đề tab đúng; bấm "Trang giới thiệu" mở trang thứ hai ở `/`, tab Portal vẫn `/portal`; ảnh thanh bên.
**Ảnh hưởng Agent-Rules**: 01 §8 (khung Portal v2); 03.

### 2026-11-26 · WEB-PORTAL · Tách Portal khỏi landing page

**Đã làm** (nhánh `feature/WEB-PORTAL-tach-ten-mien`; Duy 26/11: tách cổng Portal ra khỏi landing page, nội bộ vào qua `agvs-portal.hisoft.vn`): landing bỏ mọi lối vào Portal — nút "Portal" trên thanh đầu, "Cổng quản trị →" trong menu điện thoại, "Cổng quản trị" ở chân trang (bỏ CSS `.portal` không còn dùng). Biến mới `VITE_SITE_URL` (`env.siteUrl`, trống = cùng tên miền khi dev / mock) + `siteHref()` ở `shared/constants/routes.ts`: các chỗ từ Portal về landing — "Trang chủ" ở thanh bên, "Về trang giới thiệu" ở trang đăng nhập, "Về trang chủ" của `StatusPage`, mở mục tải Launcher ở W-08 — dùng `<a href={siteHref()}>` (Portal và landing khác tên miền nên không dùng `<Link>`). Backend (`build-web.sh`) đặt `VITE_SITE_URL` từ `SITE_DOMAIN`; nginx chuyển `agvs.hisoft.vn/portal`, `/login` sang `agvs-portal`.
**Kiểm tra**: typecheck, lint, build sạch. Edge 1440 × 900 (Vite dev): landing không còn link nào tới `/portal` hay `/login`, không chữ "Portal" / "Cổng quản trị"; trang đăng nhập "Về trang giới thiệu" trỏ `/` (dev không đặt `VITE_SITE_URL`); không lỗi JS.
**Ảnh hưởng Agent-Rules**: 01 §3 (biến môi trường), §8 (landing); 03.

### 2026-11-26 · QA-1126 · Trang Kết quả không gọi /classes//members, tốc độ tối đa theo mục tiêu kịch bản

**Đã làm** (nhánh `fix/QA-1126-ket-qua-toc-do`, từ báo cáo kiểm thử `_qa/QA_ToanBo_2026-11-26.md`):

- **M5**: `useMembers` chỉ gọi khi có id (`enabled: !!id`), nên W-12 lúc chưa chọn lớp hết 2 request 404 và lỗi console.
- **M1**: giới hạn tốc độ của bài trên W-08 tính bằng `exerciseSpeedCap` (`utils/draft.ts`, cùng công thức với Backend `ExerciseService.SpeedCap`). Mỗi stage lấy mục tiêu `maxSpeedKmh` của kịch bản, không có thì lấy vùng nhanh nhất; bài lấy stage nhanh nhất nhưng không vượt vùng nhỏ nhất. Trước đây chỉ tính theo vùng, nên bài đẩy lùi hiện tối đa 25 km/h. Viên "Tối đa" của từng giai đoạn trên sơ đồ dùng `stageSpeedCap`.
  **Kiểm tra**: lint, build sạch. Chạy với Backend nhánh `fix/QA-1126-…` trên Edge 1440 × 900 (`manager`): `/portal/results` không còn request lỗi; bài 1 stage S07 bấm ô Tốc độ tối đa thì hiện "Tối đa 5 km/h theo mục tiêu và vùng tốc độ của các kịch bản đã chọn."
  **Ảnh hưởng Agent-Rules**: 03.

### 2026-11-25 · WEB-REF (phần 4) · Trang kịch bản theo bố cục trình soạn bài, có Tham chiếu giáo trình

**Đã làm** (Hoàng: trang kịch bản không để dạng sơ đồ, dùng bố cục như trang bài tập, có cả tham chiếu): `/portal/scenarios/:id` bỏ sơ đồ node (`ScenarioCanvas` → `ScenarioSections`), dựng như W-08: đầu trang (nút đóng, mã · trạng thái, tên), hàng số liệu một hàng (Xe, Nhóm bài, Số bước, Sự cố, Tốc độ tối đa, Loại lỗi chấm), 3 tab dạng viên Thông tin (ô chỉ đọc: tên, mô tả, tuyến, điểm xuất phát, giáo trình + nút Tham chiếu giáo trình · N; thẻ Tốc độ và hoàn thành, Thực thể tham gia) · Các bước (theo mục tiêu, mục giáo trình, sự cố gài ở bước; thẻ sự cố) · Chấm điểm (bảng loại lỗi, áp dụng, mức độ, điểm trừ, ghi "riêng" khi khác mặc định); Xem trước bên phải, dính khi cuộn.
Panel tham chiếu, ảnh trang, cây tham chiếu và API chuyển sang feature mới `manuals` (exercises và scenarios cùng dùng; scenarios import exercises sẽ vòng import). Kịch bản tra tham chiếu qua bài học LEARN cùng mã (`useScenarioLessonVersion`); panel chế độ `scenario`: thẻ đầu "Kịch bản · Mục giáo trình" (mục của kịch bản + quy trình bài học), một khối "Bước và quy tắc chấm", dòng "Đang xem từ" bỏ chữ "Giai đoạn 1".
Thêm (Hoàng): ô của tab Thông tin là chữ trong khung xám (không còn ô nhập có con trỏ / viền focus); tab Các bước bỏ dòng mục giáo trình dưới từng bước (xem ở panel Tham chiếu).
Thêm (Hoàng): panel Tham chiếu hiện mọi quy tắc của giai đoạn; quy tắc có mục riêng (khác mục của cả kịch bản) chữ đậm, bấm được; không có thì chữ mờ, không bấm. Rà CSDL: 367 quy tắc của 29 bài định sẵn đều ghi nguồn = mục của kịch bản hoặc "SRS BR-16", nên hiện mọi quy tắc đều mờ.
**Kiểm tra**: typecheck, lint sạch. Backend local + Chromium 1440 × 900 (`manager`), S07-F16D: 3 tab đúng nội dung, nút "· 18", panel mở §8.5, bấm Bước 2 → §8.5.3 tr. 8-22; 390 px không cuộn ngang.
**Ảnh hưởng Agent-Rules**: 01 §4, §8; 03.

### 2026-11-25 · WEB-REF (phần 3) · Bỏ trang xem bài riêng

**Đã làm** (Hoàng: nút Mở trình soạn không có trong bản chính, panel là chính thức): xoá `ExerciseViewPage` (`/portal/exercises/:id` với tab Nội dung / Tham chiếu / Lịch sử, nút Danh sách / Mở trình soạn); W-07 trả nút về như develop (bài định sẵn: Xem, bài khác: Sửa, đều mở `/:id/edit`); `/:id` cũ chuyển sang `/:id/edit`. Tham chiếu giáo trình xem bằng panel ở tab Thông tin (bài chỉ đọc vẫn mở được); P-10 giữ tab Tham chiếu.
Nút Tham chiếu giáo trình đổi màu giống tab bước chưa chọn (nền thẻ, vòng tròn xám, rê chuột thành xám). Thêm (Hoàng): panel bỏ chú thích góc trên (Tiêu đề mục / Câu trích / Esc) và tag mục dưới từng bước / quy tắc / thẻ Bài tập; mục Bước, Quy tắc mặc định thu gọn, mọi giai đoạn mở. Bấm dòng (hoặc thẻ Bài tập) mở mục đầu tiên; chỗ trích nhiều mục thì chọn mục ở khung xem bên phải.
**Kiểm tra**: typecheck, lint sạch; Backend local + Chromium: EX04-F16D mở panel → 2 giai đoạn, Bước / Quy tắc thu gọn; bấm Bước 3 → §8.3.1 tr. 8-19; console không lỗi.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-11-25 · WEB-REF (phần 2) · Panel Tham chiếu giáo trình ở màn soạn bài

**Đã làm** (nhánh `claude/project-thread-jvrr83`; Hoàng duyệt bản mẫu HTML): W-08 tab Thông tin có nút "Tham chiếu giáo trình · N" cạnh ô Quy trình tham chiếu (bài chưa lưu lần nào thì khoá). Bấm mở `ReferencePanel` đè lên màn soạn bài (chừa thanh bên, trượt vào từ phải, Esc / nút ← đóng): trái là thẻ Bài tập (mục của quy trình tham chiếu), mỗi giai đoạn một thẻ có mã kịch bản ngắn (`S06-F16D`), mục Bước (mọi bước bắt buộc, bước chưa ghi mục thì mờ) và Quy tắc (chỉ quy tắc có mục) thu gọn được; phải là ảnh trang của mục đang chọn (dòng "Đang xem từ …", câu trích gộp trùng, khoanh tiêu đề, tô câu). Thanh chia kéo ngang 280 – 720 px, bấm đúp về 400, phím ← →, nhớ độ rộng. `utils/referenceTree` đảo "mục → chỗ dùng" của `GET /exercise-versions/{id}/references` thành cây; bỏ tham chiếu chương ("ch.10"), mục không có trong mục lục và nguồn khác (SRS…). Lưu nháp thì tải lại tham chiếu.
**Quyết định**: tham chiếu là của bản đã lưu (API theo phiên bản), có thay đổi chưa lưu thì panel nhắc Lưu nháp. Trang mở trước là trang của mục (API chưa có trang theo từng chỗ dùng "bước 5 – 7"), bấm câu trích để tới đúng trang. Tab Tham chiếu ở trang xem bài và P-10 giữ nguyên.
**Kiểm tra**: lint, typecheck, build sạch. Backend local (Postgres 16, đã nạp 2 gói ảnh) + Chromium 1440 × 900, `manager`, bài EX05-F16D: nút "· 41", panel 2 giai đoạn, bấm Bước 3 giai đoạn 2 → §8.6 tr. 8-24 khoanh tiêu đề; kéo thanh chia → 614 px; Esc đóng; 390 px panel xếp dọc; console không lỗi.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-11-25 · WEB-STATS-ROW · W-08: hàng số liệu luôn một hàng

**Đã làm** (nhánh `feature/WEB-STATS-ROW-mot-hang`; Duy: Xe / Giai đoạn / Thời gian / Ngưỡng đạt / Tốc độ / Thời gian trong ngày thành một hàng, không đủ chỗ thì thu nhỏ chữ): hàng số liệu `flex-nowrap` trong khung `@container`; cỡ số `--stat-size` = clamp(0.8rem, 2.6cqi, 1.25rem), nhãn `--stat-label` = clamp(0.625rem, 1.7cqi, 0.75rem), khoảng cách clamp(0.5rem, 3cqi, 2.5rem); `NumberStat`, `TimeOfDayStat` dùng các biến này (ô chọn thời gian trong ngày rộng theo cỡ chữ). Màn rất hẹp thì cuộn ngang trong hàng. Chip "N vấn đề / Đủ điều kiện nộp" chuyển lên cạnh Lưu nháp / Nộp duyệt để hàng số liệu có trọn bề ngang.
**Kiểm tra**: lint, typecheck sạch. Edge chạy ẩn: 1280 / 1440 / 1700 px đều một hàng, không cuộn (chữ số 12,8 / 16 / 20 px); 390 px trang không cuộn ngang.
**Còn treo**: ở 1280 px thanh trên cùng của Portal tràn 25 px (nút tài khoản), có sẵn từ trước, mọi trang đều bị.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-25 · WEB-PREVIEW-UP · W-08: Xem trước bài ngang hàng số liệu

**Đã làm** (nhánh `feature/WEB-PREVIEW-UP-xem-truoc-len-tren`; Duy: kéo khung xem trước lên cho bằng hàng Xe / Giai đoạn / Thời gian…): ở tab Thông tin (khi bài có giai đoạn), trang soạn bài chia 2 cột từ hàng số liệu trở xuống — trái: số liệu, ghi chú, tab, form Thông tin; phải: Xem trước bài (cột 20 – 30rem, dính khi cuộn). Tab Sơ đồ giai đoạn vẫn một cột, sơ đồ chiếm cả bề ngang. Dưới xl xếp một cột như cũ.
**Kiểm tra**: lint, typecheck sạch. Backend local + Edge chạy ẩn 1440 × 900: mép trên khung xem trước = mép trên nhãn "Xe" (200 px); tab Sơ đồ giai đoạn không có cột xem trước, sơ đồ rộng 1085 px; 390 px không cuộn ngang.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-25 · WEB-SCENARIO-VIEW · Kịch bản chỉ xem, bày hết nội dung trên sơ đồ

**Đã làm** (nhánh `feature/WEB-SCENARIO-VIEW-chi-xem`; Duy: kịch bản không cho chỉnh gì hết, hiện ra hết trong sơ đồ cho dễ nhìn; đổi nút Sửa thành Xem)

- `ScenarioCanvas` viết lại, chỉ xem: cột trái (tiêu đề "(●) Kịch bản" + trục rẽ nhánh) gồm thẻ Các bước (theo mục tiêu, đủ chữ, mục giáo trình, nhãn "Có thể gài: <sự cố>" ở bước có sự cố), Sự cố có thể gài (trigger, thời gian phản ứng), Tốc độ và hoàn thành, Chấm điểm (loại lỗi, bắt buộc / tuỳ chọn, mức độ, điểm trừ); cột phải gồm Thông tin, Xem trước (hoạt cảnh), Thực thể tham gia. Thẻ xếp theo luồng CSS, nét trục / nhánh bằng viền; cỡ khung đo bằng ResizeObserver cho Vừa khung. Kéo / phóng như sơ đồ giai đoạn.
- Bỏ `ScenarioEditForm`, `FaultOptionsPanel`, `useUpdateScenario`, `toUpdateRequest`, `useApronMaps`. Danh sách W-05: nút Sửa → Xem (mở sơ đồ), bỏ nút Sự cố; giữ Ngừng dùng / Dùng lại.

**Quyết định**: điểm trừ riêng theo kịch bản vẫn chỉnh ở W-06 (tab Điểm trừ theo kịch bản) — đó là cấu hình chấm, không sửa khung kịch bản. API `PUT /scenarios/{id}` của Backend vẫn còn, Web không gọi nữa.
**Kiểm tra**: lint, typecheck sạch. Backend local + Edge chạy ẩn (`manager`): dòng S07-F16D chỉ còn Xem, Ngừng dùng; Xem → 7 thẻ, 8 bước, bước 2 có 2 nhãn sự cố, không ô nhập nào; S10-F4D 2 mục tiêu, 7 bước; mở ở 60 %; 390 px không cuộn ngang; console không lỗi.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-11-25 · WEB-SCENARIO-EDIT · Sửa kịch bản ngay trên sơ đồ, bỏ hộp thoại

**Đã làm** (nhánh `feature/WEB-SCENARIO-EDIT-sua-tren-so-do`; Duy: bỏ hộp Sửa kịch bản, sơ đồ kịch bản giống sơ đồ giai đoạn của bài tập cho dễ khớp)

- `ScenarioCanvas` viết lại theo đúng khuôn sơ đồ giai đoạn (`stageBox` / `stageEdges`): tiêu đề "(●) Kịch bản" + mã, 4 viên (số bước · mục tiêu, sự cố có thể gài, vùng tốc độ, loại lỗi chấm), thẻ thông tin (tên, nhóm, xe, tuyến, xuất phát, tối đa), thẻ Hoàn thành (đích, dung sai). Bấm node mở `FloatingPanel` với tab Thông tin (hoạt cảnh + mô tả + thông tin cố định + thực thể tham gia) · Bước · Sự cố · Tốc độ (vùng tốc độ + dung sai) · Chấm điểm (chỉ xem, liên kết sang W-06 tab Điểm trừ theo kịch bản).
- `ScenarioEditorDialog` → `ScenarioEditForm` (một form, ba phần ẩn / hiện theo tab, một nút Lưu; lỗi nằm ở tab khác thì tự chuyển tab); `FaultOptionsDialog` → `FaultOptionsPanel`. Chia cột theo bề rộng bảng (`@container`), không theo màn hình.
- Danh sách W-05: Sửa / Sự cố mở sơ đồ với bảng chỉnh ở tab Thông tin / Sự cố (`?panel=`).
- `FloatingPanel`, `stageLayout` chuyển lên `shared` (2 tính năng dùng).

**Kiểm tra**: lint, typecheck sạch. Backend local + Edge chạy ẩn (`manager`): bấm Sửa S07-F16D → `/portal/scenarios/<id>?panel=info`, tab Thông tin có hoạt cảnh; sửa mô tả → "Đã lưu thành công.", trả lại như cũ; tab Bước 8 ô; bấm viên "3 sự cố có thể gài" → tab Sự cố có nút Lưu sự cố, không tràn ngang; tab Chấm điểm; 390 px không cuộn ngang trang; console không lỗi.
**Ảnh hưởng Agent-Rules**: 01 §4, §8; 03.

### 2026-11-25 · WEB-SCENARIO-MAP · Sơ đồ kịch bản dạng node (chỉ xem)

**Đã làm** (nhánh `feature/WEB-SCENARIO-MAP-so-do-kich-ban`; Duy: kịch bản cũng hiện dạng node, kịch bản do dev đặt sẵn không sửa được)

- Trang `/portal/scenarios/:id` (`ScenarioDetailPage`, `ScenariosRoutes`): bấm tên kịch bản ở W-05 để mở. Đầu trang: mã, xe, nhóm, trạng thái, nút Sự cố / Sửa (mở đúng hộp thoại của W-05).
- `ScenarioCanvas`: thẻ thông tin (mô tả, xe, nhóm, tuyến, xuất phát, giáo trình, bản đồ) → mục tiêu nối nhau theo hàng tiêu đề → mỗi mục tiêu kéo xuống chuỗi bước (mã giáo trình, chữ bước, tuỳ chọn) → thẻ Hoàn thành (dung sai, vùng tốc độ). Sự cố "khi tới bước n" là viên cam nối nét đứt cạnh đúng bước; sự cố theo thời gian / vị trí ở thẻ bên trái; thẻ Chấm điểm liệt kê loại lỗi, bắt buộc / tuỳ chọn / theo điều kiện và điểm trừ (riêng của kịch bản, không có thì mặc định). Kéo / phóng như sơ đồ giai đoạn; nhãn "Chỉ xem".
- Cột phải: hoạt cảnh xem trước + danh sách bước đầy đủ (cho trình đọc màn hình và để chép chữ; sơ đồ là hình).
- `useCanvasView` chuyển từ `exercises/hooks` lên `shared/hooks` (2 tính năng dùng).

**Kiểm tra**: lint, typecheck sạch. Backend local + Edge chạy ẩn (`manager`): S07-F16D 8 bước + sự cố gãy chốt cạnh bước 2; S10-F4D 2 mục tiêu, 7 bước; S01-F16D 14 bước; chữ bước không bị cắt (thẻ cao 96); 390 px không cuộn ngang trang; console không lỗi.
**Ảnh hưởng Agent-Rules**: 01 §4, §8; 03.

### 2026-11-25 · WEB-SEVERITY · Mức độ tự theo điểm trừ, ô chọn thẳng hàng

**Đã làm** (nhánh `feature/WEB-SEVERITY-thang-5-muc`, chồng lên WEB-PREVIEW #71; Backend BE-SEVERITY, contract.21; Duy: mức độ không chỉnh tay, tự theo điểm; sửa các ô bên cao bên thấp)

- `gen:api` theo contract.21. `severityOf` + `SEVERITY_LABELS` 5 mức (Nhẹ, Nặng, Rất nặng, Nghiêm trọng, Nguy hiểm) ở `simulation-settings`, `exercises` và `results` dùng lại.
- W-08 tab Quy tắc: ô chọn mức độ thay bằng nhãn tự suy (Nguy hiểm đỏ, Rất nặng / Nghiêm trọng cam), đổi điểm trừ hay loại lỗi là mức đổi theo; quy tắc dựng từ kịch bản cũng suy mức.
- W-06: tab Điểm trừ theo kịch bản hiện mức theo điểm đang nhập; tab Quy tắc chấm điểm đổi cột "Nghiêm trọng" thành "Nguy hiểm" (đánh rớt bài) kèm câu giải thích thang.
- `FormField` thêm `content-start`: trước đó ô cạnh ô có dòng gợi ý bị kéo cao theo hàng, nhãn và ô chọn giãn ra nên lệch (Điểm xuất phát / Động cơ, Tuyến / Điểm kết thúc). Sửa ở đây là hết cho mọi form.
- Bảng chỉnh phóng to thì khung hoạt cảnh xem trước giới hạn `max-w-md` (trước giãn hết bề ngang).

**Kiểm tra**: lint, typecheck, build sạch. Backend local (bản BE-SEVERITY) + Edge chạy ẩn: tab Quy tắc giai đoạn 1 hiện Nguy hiểm / Nặng / Nặng / Nặng / Nhẹ, đổi 10 → 15 thành Rất nặng; bảng phóng to: Điểm xuất phát và Động cơ cùng mép trên, Tuyến và Điểm kết thúc cùng mép trên, cao đều 40 px.
**Ảnh hưởng Agent-Rules**: 01 §8; 03.

### 2026-11-25 · WEB-PREVIEW · Hoạt cảnh xem trước kịch bản như Unity

**Đã làm** (nhánh `feature/WEB-PREVIEW-hoat-canh-xem-truoc`, chồng lên WEB-SIDEBAR #70; Duy: thêm hoạt cảnh "Xem trước" như trong Unity)

- Xuất 19 hoạt cảnh S-09 từ `LessonPreviewLibrary` của Unity (Unity Editor, không Play, không sửa asset): `public/media/previews/lesson-previews.json` (105 KB, khoá = mã kịch bản `S07-F16D`… thay T-07 / G-07) + 16 hình nhìn từ trên xuống (`sprites/`, 100 KB). Lệnh xuất lưu ở `tools/lesson-previews/ExportLessonPreviews.cs` — Unity đổi hoạt cảnh thì chạy lại.
- `shared/components/LessonPreview`: sân khấu 400 × 280, nội suy smoothstep như `PreviewActor.Evaluate`, vật con theo vật cha (tính phẳng, độ mờ không kế thừa), hình có màu tô bằng mask như `Image.color`, mờ đầu / cuối vòng lặp; nhiều mã thì chiếu lần lượt từng giai đoạn (chip "Giai đoạn i/n", nút chọn giai đoạn) như S-10; danh sách bước tô bước đang diễn ra; nút tạm dừng; dừng khi khuất màn hình; giảm chuyển động thì đứng ở khung hình chính.
- Gắn vào: hộp sửa kịch bản (W-05), hộp thêm giai đoạn (`ScenarioPicker`), tab Thiết lập của bảng chỉnh giai đoạn, tab Thông tin của W-08 ("Xem trước bài" chiếu mọi giai đoạn).

**Kiểm tra**: lint, typecheck sạch. Backend local + Edge chạy ẩn (`manager`): S07-F16D xe dịch x 53 → 108 sau 2,5 giây, bước 2 "Đẩy lùi theo vạch dẫn PB-01" được tô; bài 5 giai đoạn hiện "Giai đoạn 1/5", bấm giai đoạn 2 → "Giai đoạn 2/5"; hộp thêm giai đoạn có hoạt cảnh S01-F16D; 390 px không cuộn ngang; console không lỗi.
**Ảnh hưởng Agent-Rules**: 01 §4, §8; 03.

### 2026-11-25 · WEB-SIDEBAR · Xoá giai đoạn trên sơ đồ, thanh bên dạng danh sách nhóm, Hồ sơ ở thanh bên

**Đã làm** (nhánh `feature/WEB-STAGE-DEL-xoa-giai-doan`; Duy: cần bỏ giai đoạn, 3 tự đôn lên; thanh bên kiểu danh sách nhóm nhưng giữ phong cách mình; thêm Hồ sơ)

- W-08: mỗi tiêu đề giai đoạn trên sơ đồ có nút thùng rác (nút riêng, không lồng trong node). Bấm → hộp xác nhận nói giai đoạn nào bị bỏ và giai đoạn sau đôn lên; xoá xong đánh số lại (`renumber`), bảng chỉnh đang mở giai đoạn đó thì đóng, mở giai đoạn sau thì dời theo. Nút xoá trong bảng chỉnh (tab Thiết lập) cũng qua hộp xác nhận (trước đó xoá ngay). Chỉ lưu khi bấm Lưu nháp.
- Thanh bên: nhóm có tiêu đề chữ hoa (Tổng quan, Nội dung mô phỏng, Đào tạo, Quản trị hệ thống), mọi màn luôn hiện; màn đang mở là viên sáng có bóng, biểu tượng trong vòng mực; Duyệt bài tập có số bài chờ duyệt. Thu gọn chỉ còn biểu tượng, nhóm ngăn bằng vạch.
- Dưới cùng thanh bên thêm Hồ sơ (kèm họ tên, mở hộp hồ sơ / đổi mật khẩu) trên Trang chủ và Đăng xuất.

**Quyết định**: không thêm mục "Soạn bài tập" vào thanh bên — route của menu sinh từ `NAV_ITEMS` nên `/portal/exercises/new` sẽ thành route riêng đè lên trang soạn bài; nút "Soạn bài mới" ở thanh trên đã làm việc này.
**Kiểm tra**: lint, typecheck sạch. Backend local + Edge chạy ẩn (`manager`, bài nhân bản từ EX03-F16D 5 giai đoạn): hộp xác nhận "Xoá giai đoạn 2? … giai đoạn 3 thành giai đoạn 2"; xoá xong còn 4 giai đoạn, S09-F16D thành giai đoạn 2; thanh bên 3 nhóm, Bài tập đang mở, có Hồ sơ; 390 px không cuộn ngang; console không lỗi.
**Chưa kiểm**: thanh bên ở chế độ thu gọn và số bài chờ duyệt khi có bài PENDING (CSDL dev không có).
**Ảnh hưởng Agent-Rules**: 01 §8; 03.

### 2026-11-24 · WEB-PENALTY · W-06 tab Điểm trừ theo kịch bản

**Đã làm** (nhánh `feature/WEB-PENALTY-diem-tru-theo-kich-ban`; Duy: trang riêng chỉnh điểm trừ theo từng kịch bản; Backend BE-PENALTY, contract.20)

- `gen:api` theo contract.20. W-06 thêm tab `penalties` "Điểm trừ theo kịch bản" (`ScenarioPenaltiesTab`): chọn xe (viên) + kịch bản (ô chọn, giữ trong URL `vehicle`, `scenario`); bảng loại lỗi của kịch bản (Áp dụng: Bắt buộc / Tuỳ chọn / Khi đêm, mưa, sương / Khi có sự cố; mức độ; điểm trừ kèm "Cho phép min – max · mặc định n", nút Mặc định khi khác mặc định); va chạm tàu bay / người khoá 100. Kiểm tra khoảng ở client (MSG-54), lỗi Backend `penalties[i].penalty` hiện đúng ô. Bằng mặc định thì gửi null.
- `useUpdateRulePenalties` (scenarios) làm mới chi tiết kịch bản + danh sách bài tập (bài định sẵn lên phiên bản mới).
- W-08: quy tắc dựng từ kịch bản lấy `ruleOptions[].penalty`, không có mới lấy mặc định của tab Quy tắc chấm điểm.

**Kiểm tra**: lint, typecheck, build sạch. Backend local + Edge chạy ẩn (`manager`): S07-F16D hiện 9 loại lỗi, Quá tốc độ 15 (đã lưu qua API), gợi ý "Cho phép 5 – 30 · mặc định 10"; Lệch tuyến 99 → "Điểm trừ phải là số nguyên từ 5 đến 30."; 12 → "Đã lưu thành công.", 2 nút Mặc định; 390 px không cuộn ngang trang (bảng cuộn trong khung như tab Quy tắc chấm điểm); console chỉ có lỗi của tiện ích Edge.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-11-24 · WEB-EDITOR-A · W-08 bố cục A: một màn, sửa ngay trên sơ đồ

**Đã làm** (nhánh `feature/WEB-EDITOR-A-bo-cuc-mot-man`; Duy: Môi trường, Quy tắc chấm điểm, Xem lại khó nhìn vì mỗi lần bấm là sang trang khác — chọn đề xuất A)

- 5 bước còn 2 tab: Thông tin · Sơ đồ giai đoạn. Bỏ `EnvironmentStep`, `RulesStep`, `ReviewStep` và thanh Bước trước / Bước sau.
- Hàng số liệu trên đầu sửa tại chỗ: Thời gian, Ngưỡng đạt, Tốc độ tối đa (bấm → ô nhập, Enter / rời ô để đóng, gợi ý khoảng cho phép), Thời gian trong ngày (ô chọn).
- Bảng chỉnh giai đoạn có 3 tab Thiết lập / Quy tắc / Hoàn thành; viên "N quy tắc chấm" mở tab Quy tắc, thẻ Điều kiện hoàn thành mở tab Hoàn thành, sơ đồ vẫn ở sau. Tab có chấm đỏ khi phần đó có lỗi.
- Tab Quy tắc (`StageRules`): mỗi quy tắc một dòng (loại lỗi, mức độ, điểm trừ, khoá nếu bắt buộc), mũi tên bung cách phát hiện / sự kiện / ngưỡng / nguồn / lời nhắc; vẫn giữ luật BE-RULES (chỉ loại lỗi của kịch bản).
- Chip "N vấn đề" / "Đủ điều kiện nộp" thay bước Xem lại: bấm mở danh sách, bấm một vấn đề tới đúng ô số liệu, tab Thông tin hoặc giai đoạn + tab + dòng quy tắc (`locateField`). Nộp duyệt còn lỗi thì tự mở danh sách; vấn đề Backend báo (MSG-49) cũng vào danh sách.
  **Kiểm tra**: lint, typecheck sạch. Backend local + Edge chạy ẩn 1440 × 900 (bài "Test E2E: Pushback A320 PB-01", `manager`): viên quy tắc mở tab Quy tắc (2 dòng), bung chi tiết, tab Hoàn thành; sửa Thời gian 999 → chip "1 vấn đề", bấm vấn đề mở ô Thời gian kèm lỗi MSG-64; console không lỗi.
  **Chưa kiểm**: bấm vấn đề nằm ở một dòng quy tắc (cuộn tới dòng); trên 390 px khung trang soạn bài rộng 432 px bị cắt mép phải — có sẵn trên develop, chưa sửa.
  **Ảnh hưởng Agent-Rules**: 01 §4, §8; 03.

### 2026-11-24 · WEB-RULES · Quy tắc chấm W-08 theo kịch bản

**Đã làm** (nhánh `feature/WEB-RULES-quy-tac-theo-kich-ban`, đi cùng Backend BE-RULES / contract.19): `npm run gen:api` (`Scenario.ruleOptions`); `draft.ts`: `ruleOptionsFor`, `allowedRuleKeys`, `defaultRules` (stage mới có sẵn quy tắc bắt buộc + tuỳ chọn của kịch bản), `normalizeRules` khi lưu (bỏ quy tắc ngoài phạm vi — vd. LIGHTS khi đổi sang ban ngày quang, thêm quy tắc bắt buộc còn thiếu). `RulesStep`: chọn loại lỗi chỉ trong danh sách của kịch bản; quy tắc bắt buộc khoá, không xoá, ghi "Bắt buộc theo kịch bản."; quy tắc ngoài phạm vi báo lỗi; "Thêm quy tắc…" là ô chọn.
**Kiểm tra**: lint + typecheck sạch; với Backend local: tạo bài S01 lưu 201, đổi stage sang ngày quang thì LIGHTS tự bỏ.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-24 · WEB-FIX · Sửa các chỗ còn lệch sau khi rà Web

**Đã làm** (nhánh `feature/WEB-FIX-ra-soat-giao-dien`; Duy: rà Web, sửa hết trừ phần quên mật khẩu)

- Landing, mục Phương tiện: mã bài học theo mã kịch bản mới `S01-F16D`… `S10-F4D` thay G-0n / T-0n; bỏ `lessonRange` không dùng.
- W-14: cột Đối tượng và hộp Chi tiết hiện tên tiếng Việt (`TARGET_LABELS`, thêm `RESULT`); ô Loại đối tượng đổi từ ô gõ mã sang ô chọn.
- Chữ: "Rollback bản phát hành" → "Thu hồi bản phát hành" (khớp nút ở W-15); cột "Heartbeat cuối" ở bảng Đang tập → "Tín hiệu cuối".
- W-07: thêm ô lọc loại bài (Bài học / Luyện tập / Tự soạn, `?purpose=`, cần Backend contract.18); `PURPOSE_LABELS`.
- W-12: ô lọc Bài tập chia nhóm Tự soạn / Luyện tập / Bài học (`optgroup`). Không bỏ bài học vì bài học vẫn giao được cho lớp.
- W-02 TM / Instructor: thẻ Phương tiện có lối tắt "Quản lý xe" thay chữ "Phương tiện" lặp với tiêu đề.
- W-03: tài khoản `agvs-system` (chủ bài định sẵn) có nhãn "Tài khoản hệ thống", không có menu thao tác.

**Kiểm tra**: lint, typecheck, build sạch. Backend thật (nhánh BE-FIX): W-07 lọc Luyện tập 10 bài, Bài học 19; W-12 nhóm 2 / 10 / 19; W-14 lọc Phương tiện, cột hiện "Phương tiện"; W-03 `agvs-system` có nhãn, 0 nút; landing 19 mã S…, 390 px không cuộn ngang.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-24 · WEB-REF · Trang xem bài tập + tab Tham chiếu giáo trình

**Đã làm** (nhánh `claude/project-thread-jvrr83`; Hoàng: mỗi bài trích M-095 / M-096, web cần chỉ ra chỗ trích, khoanh tiêu đề, số trang)
Sinh lại type (contract.18). Route `/portal/exercises/:id` (`ExerciseViewPage`): tab Nội dung (`VersionView`), Tham chiếu giáo trình, Lịch sử (chọn phiên bản, `?version=`, `?tab=` giữ trên URL); W-07 có nút Xem cho mọi bài, Sửa chỉ bài không định sẵn. `ManualReferences`: trái là mục theo giáo trình (mã, tiêu đề, trang in, số chỗ dùng, câu trích, cảnh báo lần ban hành lệch), nguồn khác (SRS…); phải là mục đang chọn: chỗ dùng (giai đoạn, bước, quy tắc, kèm "bước 13 – 17"), câu trích (bấm để mở trang và cuộn tới câu), ảnh trang có khung cam tiêu đề + nền vàng câu trích, chuyển trang theo số trang in. Màn rộng: khung trang đứng yên khi cuộn danh sách. P-10 thêm tab Nội dung / Tham chiếu giáo trình. Token `--p-mark`.
Sửa lỗi cũ: `useVersionList` đọc `.items` trong khi `GET /exercises/{id}/versions` trả mảng → P-10 không bao giờ so được với bản trước.
**Kiểm tra**: lint, typecheck sạch. Backend thật (nhánh BE-REF, đã nạp 2 gói ảnh): instructor mở S07-F16D và EX03-F16D: §8.5.3 khoanh đúng tiêu đề tr. 8-22, bấm câu "27. Di chuyển xe ra…" sang tr. 8-23 và cuộn tới câu tô vàng; 390 px không cuộn ngang.
**Chưa kiểm**: P-10 với bài đang chờ duyệt (CSDL thử không có bài PENDING), giao diện tối.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.

### 2026-11-24 · WEB-U16 · W-04 bộ phận: bỏ nút thêm, xoá thành ngừng dùng

**Đã làm** (nhánh `feature/WEB-U16-bo-phan-ngung-dung`; Duy: bộ phận đã lấy từ Unity nên bỏ nút Thêm bộ phận, đổi Xoá thành Ngừng dùng)
Sinh lại type (contract.17: `VehicleComponent.status`, `PUT /vehicles/{id}/components/{componentId}/status`). Tab Bộ phận: bỏ nút Thêm bộ phận; nút thùng rác thay bằng Ngừng dùng (hỏi xác nhận) / Dùng lại; dòng ngừng dùng mờ đi kèm chip "Ngừng dùng", dòng đếm có số bộ phận ngừng dùng. P-08 chỉ còn sửa (`useSaveComponent` chỉ PUT; `useDeleteComponent` → `useSetComponentStatus`).
**Kiểm tra**: lint, typecheck sạch. Backend thật (nhánh BE-U16): ngừng dùng `banh_xe` qua API → gói client F16D còn 46 bộ phận, dùng lại → ACTIVE.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-24 · WEB-PORTAL-V2 · Bảng chỉnh giai đoạn tự vừa khung khi thoát toàn màn hình

**Đã làm** (nhánh `fix/WEB-PORTAL-V2-bang-chinh-vua-khung`; Duy: kéo bảng to ở chế độ toàn màn hình rồi thoát thì bảng tràn khung)
`FloatingPanel` theo dõi cỡ khung sơ đồ (`ResizeObserver`): khung nhỏ lại thì co bảng (vẫn ≥ 320 × 220 px) và kéo vào trong khung;
bảng còn vừa thì giữ nguyên.
**Kiểm tra**: lint, typecheck sạch. Backend thật: toàn màn hình kéo bảng 948 × 816 px → thoát → 948 × 522 px, nằm trọn trong khung 1113 × 548 px.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-24 · WEB-PORTAL-V2 · Sơ đồ giai đoạn: cuộn tới nhóm, toàn màn hình, đổi cỡ bảng ở mọi cạnh

**Đã làm** (nhánh `feature/WEB-PORTAL-V2-so-do-giai-doan`; Duy góp ý 24/11)

- Ô tích tròn: dấu tích lệch 4 / 3 px do lề mặc định của checkbox → `m-0`, dấu tích căn giữa đúng.
- Bấm viên "N bước bắt buộc" / sự cố / thời tiết (hoặc tiêu đề, thẻ kịch bản) → bảng chỉnh mở (bung ra nếu đang thu gọn) và cuộn
  tới nhóm tương ứng; viên quy tắc chấm sang bước Quy tắc. Khung sơ đồ `overflow-clip` (trước đó `scrollIntoView` đẩy lệch cả khung).
- Nút Toàn màn hình ở thanh phóng: sơ đồ phủ cả cửa sổ + chế độ toàn màn hình của trình duyệt, Esc / nút để thoát; thanh trên cùng có
  tên bài, xe · số giai đoạn · thời gian · ngưỡng đạt, bố cục Ngang / Dọc, Lưu nháp, Nộp duyệt; bảng chỉnh chừa chỗ cho thanh.
- Bảng chỉnh đổi cỡ ở cả 4 cạnh và 4 góc, rộng 320 – 960 px, cao 220 px tới chiều cao khung, không ra ngoài khung.

**Kiểm tra**: lint, typecheck, build sạch. Backend thật (`manager`, bài Pushback hoàn chỉnh): cuộn tới sự cố, bước (cả khi phải cuộn
ngược), thời tiết, điều kiện bắt đầu; kéo cạnh trái +150 px, cạnh trên −80 px, chạm giới hạn 320 và 960 px; toàn màn hình hiện thanh

- bảng chỉnh dưới thanh, Esc thoát.
  **Chưa kiểm**: Fullscreen API thật của trình duyệt (trình duyệt thử chỉ nhận sự kiện giả, chế độ phủ cửa sổ thì đã kiểm).
  **Ảnh hưởng Agent-Rules**: 01 §8; 03.

### 2026-11-24 · WEB-PORTAL-V2 · Tab có icon, bỏ mã màn hình, bảng chỉnh nổi, ô tích tròn

**Đã làm** (nhánh `feature/WEB-PORTAL-V2-chinh-sua-2`; Duy góp ý 24/11)

- W-06: 3 tab (Thời tiết, Quy tắc chấm điểm, Giới hạn tốc độ) có ô icon + dòng gợi ý; bỏ nút "Thêm thời tiết" (vẫn sửa / ngừng dùng).
- Bỏ mã màn hình hiện trên giao diện (W-xx, P-xx): `PageHeader` không còn prop `screen`; Tổng quan, W-08, P-10, P-13, kết quả ô
  tìm màn hình. Mã vẫn nằm trong `navigation.ts` (ô tìm vẫn tìm được theo mã) và trong comment.
- W-08: bảng Chỉnh giai đoạn là cửa sổ nổi (`FloatingPanel`): kéo thanh tiêu đề để di chuyển, kéo góc dưới phải để đổi cỡ, thu gọn
  (chỉ còn thanh tiêu đề), phóng to đầy khung / thu nhỏ lại (cả bấm đúp thanh tiêu đề), giữ vị trí khi đổi giai đoạn.
- Ô tích tròn có dấu tích (`shared/components/RoundCheck`, vẫn là checkbox gốc) thay mọi checkbox Portal.
- Nút "Chạy thử trong mô phỏng": viên có ô Play mực + dòng "Mở AGVS Launcher", nhấc nhẹ khi rê.

**Kiểm tra**: lint, typecheck, build sạch. Backend thật (`manager`): tab W-06 có icon, không còn nút thêm; bảng chỉnh kéo −300 / +40 px,
đổi cỡ −100 / −150 px, thu gọn còn 52 px, phóng to đầy khung, đổi giai đoạn giữ vị trí; bảng hẹp xếp 1 cột (container query); ô tích tròn,
nút Chạy thử mới.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-23 · WEB-PORTAL-V2 · Model 3D ở thẻ xe, tìm kịch bản, bảng chỉnh giai đoạn, nút Chạy thử

**Đã làm** (nhánh `feature/WEB-PORTAL-V2-chinh-sua`; Duy góp ý 5 điểm)

- Khung 3D dùng chung: `shared/components/VehicleModelStage` (three.js, tách chunk) + `VehicleModelView` (tải lười, rơi về ảnh tách nền
  khi đang tải / WebGL lỗi / giảm chuyển động), `shared/constants/vehicleModels` (`vehicleModelId`, `LAP_MS`). Thẻ Phương tiện ở W-02 TM /
  Instructor và thẻ chọn xe ở W-04 hiện model xoay thay ảnh cảnh quay; màn đăng nhập dùng chung khung này.
- Hộp thêm giai đoạn: ô tìm theo mã / tên / nhóm, không dấu ("day lui" ra "Đẩy lùi").
- Bảng chỉnh giai đoạn chia 5 nhóm có viền + icon: Điều kiện bắt đầu, Tuyến và điểm kết thúc, Bước bắt buộc (đếm đã chọn), Sự cố khẩn
  cấp, Thời tiết. Thời tiết chọn bằng ô có icon (trời quang / mưa / sương mù, tầm nhìn) — `WeatherPicker`, nhóm radio dùng được bàn phím.
- W-08: nút "Chạy thử trong mô phỏng" dưới Nộp duyệt: lưu nháp nếu còn thay đổi rồi mở `agvs-launcher://test-run?exercise=<id phiên bản>`,
  kèm lời nhắc tải Launcher (trình duyệt không cho biết đường dẫn có mở được app hay không).

**Kiểm tra**: lint, typecheck, build sạch. Backend thật (`manager`): W-02 và W-04 có khung 3D vẽ đúng kích thước; tìm "day lui" ra S07, S08;
thêm S07-F16D → bảng chỉnh có 5 nhóm, 5 ô thời tiết.
**Chưa kiểm**: mở Launcher thật từ nút Chạy thử (cần bản Launcher có đăng ký `agvs-launcher://`, làm ở repo Launcher).
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-23 · WEB-PORTAL-V2 · Thiết kế lại W-01 Đăng nhập

**Đã làm** (nhánh `feature/WEB-PORTAL-V2-dang-nhap`; Duy: làm lại UI đăng nhập cho đẹp, hợp phong cách, có hiệu ứng)

- Hai cột: trái là model 3D xuất từ Unity (`LoginVehicleStage`, tách chunk three.js): F16D xoay đủ một vòng (9 giây) rồi tới F4D, lặp mãi; tên xe + thanh tiến độ bấm được để chọn xe, tiêu đề + chip 3 vai trò dùng Portal; WebGL lỗi hoặc giảm chuyển động thì hiện ảnh tách nền (Duy: thay cảnh quay bằng model 3D); phải là biểu mẫu: ô logo mực,
  "Chào mừng trở lại", ô nhập dạng viên có icon, nút hiện / ẩn mật khẩu, nút Đăng nhập dạng viên mực có mũi tên trượt, lỗi rung
  nhẹ, dòng nhắc học viên dùng Launcher, nút sáng / tối góc trên (dùng chung `shared/hooks/portalTheme`, chuyển từ
  `features/portal/hooks`). Màn < lg: khung cảnh quay thành dải trên cùng.
- Hiệu ứng vào màn so le (`login-rise`), `login-drift`, `login-shake`, `login-progress` trong `portal.css`; tắt hết khi
  `prefers-reduced-motion`.
- Logic đăng nhập giữ nguyên (MSG-01, MSG-19, MSG-21, MSG-30, xoá ô mật khẩu khi sai).

**Kiểm tra**: lint, typecheck, build sạch. Backend thật: sai mật khẩu → MSG-01 + rung, đúng → vào W-02. Sáng, tối, 1440 px,
390 px không cuộn ngang; xe tự đổi F16D → F4D sau một vòng.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-23 · WEB-PORTAL-V2 · Các màn danh sách theo thiết kế mới

**Đã làm** (cùng nhánh `feature/WEB-PORTAL-V2-dao-tao`; Duy: làm tiếp các màn danh sách)

- Thành phần nền: nút dạng viên, ô nhập / chọn bo tròn, bảng thoáng hơn (ô `px-4 py-3`), chip trạng thái đậm hơn, tab Radix
  thành rãnh xám + viên mực — mọi màn Portal đổi theo.
- `FilterPills` (bộ lọc dạng viên) và `DataTable toolbar` (bộ lọc nằm trong thẻ bảng).
- W-07: ô tìm có icon, chọn xe, lọc trạng thái bằng viên. W-05: lọc xe + trạng thái bằng viên, nhóm bài, đếm kịch bản trong thẻ.
- W-09: hai cột — hàng chờ bên trái (chọn sẵn bài cũ nhất, duyệt xong tự sang bài kế), P-10 bên phải (`ReviewDialog` →
  `ReviewPanel`, cùng logic duyệt / trả lại).
- W-10: lưới thẻ lớp (ô mã lớp, số học viên, bài giao mở, nút sửa), lọc trạng thái bằng viên. W-11: viên mực mã lớp có nút chép
  và tạo mã mới; Học viên / Bài đã giao hai cột trên màn rất rộng.
- W-04: thẻ chọn xe có ảnh cảnh quay Unity, xe đang chọn là thẻ mực. W-12: bộ lọc trong thẻ, ô tổng hợp bo 3xl (ô Học viên là
  thẻ mực), Xuất CSV là nút chính. W-14, W-15: bộ lọc trong thẻ.

**Kiểm tra**: lint, typecheck, build sạch. Backend thật: `instructor` — W-07, W-10, W-11, W-12; `manager` — W-04, W-05, W-09
(hàng chờ trống). 390 px: W-07, W-05 không cuộn ngang. Tải lại trang không có yêu cầu lỗi.
**Chưa kiểm**: P-10 trong cột phải khi có bài chờ duyệt (CSDL dev không có bài PENDING); W-06 và W-13 chỉ đổi theo thành phần nền.
**Ảnh hưởng Agent-Rules**: 01 §8 (thành phần nền dạng viên, FilterPills, màn hai cột); 03.

### 2026-11-23 · WEB-PORTAL-V2 · Soạn bài dạng node map, Tổng quan Training Manager / Instructor

**Đã làm** (nhánh `feature/WEB-PORTAL-V2-dao-tao`; Duy: code theo thiết kế, phần tạo bài tập là node map như canvas Artifacts,
giữ chuột giữa để kéo, Ctrl + lăn chuột để phóng to / thu nhỏ mọi giai đoạn)

- W-08 bước 2 thay danh sách thẻ bằng `StageCanvas`: cụm node mỗi giai đoạn (tiêu đề + mã kịch bản, viên bước bắt buộc / sự cố
  / thời tiết / quy tắc, thẻ kịch bản có tuyến / xuất phát / tốc độ tối đa, thẻ điều kiện hoàn thành), nét nối vuông góc + mũi
  tên giữa các giai đoạn, nút "+" mở hộp chọn kịch bản (`ScenarioPicker`), bảng chỉnh bên phải (`StageCard compact`), nhãn
  "Cần sửa" khi giai đoạn có lỗi. Bố cục Ngang / Dọc. Thanh phóng: −, %, +, Vừa khung. Mở lần đầu vừa khung nhưng không nhỏ
  hơn 60 % để đọc được chữ. Bỏ `StagesStep`.
- Đầu trang W-08 theo thiết kế: nút đóng tròn, mã bài + trạng thái, hàng số liệu (xe, số giai đoạn, thời gian, ngưỡng đạt, thời
  gian trong ngày), Lưu nháp / Nộp duyệt luôn ở trên, tab bước dạng viên đánh số; thanh dưới chỉ còn về bước trước / bước sau.
- W-02 TM / Instructor (`StaffDashboard`) thay trang cũ. Tách `Stat`, `CardTitle` khỏi `AdminDashboard` sang `DashboardParts`.

**Kiểm tra**: lint, typecheck, build sạch. Backend .NET develop + Postgres Docker: bài "Pushback hoàn chỉnh" 5 giai đoạn hiện
35 node; Ctrl + lăn (sự kiện wheel ctrlKey) đổi 60 % → 94 % và chặn phóng trang; kéo chuột giữa đè lên node và kéo chuột trái
trên nền đều dời khung; bấm node mở bảng chỉnh; bài mới: thêm S07-F16D qua nút + → hiện node + bảng chỉnh; Dọc và giao diện tối
đúng. Tổng quan `manager`, `instructor` hiện số liệu thật; Console không lỗi sau khi tải lại.
**Chưa làm**: các màn danh sách (W-04 – W-07, W-09 – W-13) mới đổi khung, nội dung chưa theo thiết kế mới; biểu đồ Lượt tập (chờ
Backend, xem "Cần chốt"). Kéo bằng chuột giữa mới thử bằng sự kiện giả, chưa thử chuột thật.
**Ảnh hưởng Agent-Rules**: 01 §8 (node map W-08, Tổng quan TM / Instructor); 03.

### 2026-11-23 · WEB-PORTAL-V2 · Khung Portal mới + Tổng quan Admin, giao diện sáng / tối

**Đã làm** (nhánh `feature/WEB-PORTAL-V2-giao-dien-admin`; Duy 23/11: đưa thiết kế Artifact vào code, làm Admin trước)

- **Khung Portal** (`PortalLayout`, `PortalSidebar` thay `SidebarNav`, `PortalTopBar`, `UserMenu`): thanh bên ngà thu gọn /
  mở rộng, nhóm đang mở hiện màn con nối thanh dọc vuông góc, Trang chủ + Đăng xuất (hỏi xác nhận) ở dưới; ngăn kéo trên
  màn < lg. Thanh trên: tìm màn hình theo tên / mã W-xx (bỏ dấu), tab các màn của nhóm, việc chính theo vai trò, nút sáng /
  tối, menu tài khoản tròn.
- **Sáng / tối**: token `--p-*` ở `portal.css` (`html.portal` + `[data-theme=dark]`), theme shadcn map lại;
  `PortalThemeProvider` gắn `data-theme` lên `<html>` (hộp thoại Radix ở `<body>` cũng đổi), rời Portal thì gỡ — Landing
  không đổi. Body Portal lấy màu chữ theo theme (trước đó hộp thoại ở chế độ tối bị chữ đen).
- **W-02 Admin** (`AdminDashboard`): 4 ô số liệu (tài khoản hoạt động + đã vô hiệu, đăng nhập hôm nay + 14 ngày,
  Simulation Client / Launcher đang phát hành), biểu đồ cột lượt đăng nhập 14 ngày (bảng ẩn cho trình đọc màn hình), vòng
  tài khoản theo vai trò (bấm vai trò mở W-03 đã lọc), thao tác gần đây (bỏ đăng nhập / xuất), bản phát hành gần đây.
  TM / Instructor giữ W-02 cũ, làm ở bước sau.
- W-15 mở sẵn hộp Phát hành khi có `?upload=1`; `DataTable`, `Card` bo `rounded-3xl` trên nền thẻ; thêm `formatDayMonth`;
  audit / releases export thêm `ACTION_LABELS`, `useClientReleases`.

**Kiểm tra**: `npm run lint`, `npm run build` sạch; `dev:mock` 1440 × 900 sáng + tối: Tổng quan Admin, Người dùng, Bản
phát hành (nút Phát hành bản mới mở hộp, đóng thì bỏ `?upload`), Nhật ký, thu gọn thanh bên, menu tài khoản; 375 px: thanh
trên một dòng, ngăn kéo menu, không cuộn ngang. Console chỉ có 502 lúc Prism chưa chạy xong.
Backend .NET thật (develop 56764b0, Postgres Docker, tài khoản `admin`): Tổng quan hiện 5 tài khoản hoạt động / 2 đã
vô hiệu, 7 tài khoản theo vai trò (khớp W-03), 74 lượt đăng nhập 14 ngày (khớp nhật ký lọc Đăng nhập), Simulation Client
1.0.0 / Launcher 0.1.0 (khớp W-15), thao tác gần đây có tên loại đối tượng tiếng Việt (`TARGET_LABELS`).
**Chưa kiểm**: màn của TM / Instructor mới đổi khung, chưa theo thiết kế mới.
**Ảnh hưởng Agent-Rules**: 01 §8 (khung Portal v2, sáng / tối, token `--p-*`); 03.

### 2026-11-22 · WEB-LANDING-V4 · Gọn landing: bảng cấu hình máy, Cảnh quay xếp dọc, bỏ Giảng viên và dải số liệu

**Đã làm** (nhánh `feature/WEB-LANDING-V4-gon-faq-canh-quay`; Duy 22/11, 5 ảnh + góp ý thêm)

- **Hỏi đáp ▸ Máy tính cần cấu hình thế nào?**: bảng Tối thiểu / Khuyến nghị (Hệ điều hành, CPU, RAM, Card đồ hoạ, Ổ đĩa, Màn hình, Mức đồ hoạ), dòng nào khác giữa laptop và máy bàn thì ghi cả hai; số liệu chép đúng `AGVS_Laucher/src/features/help/components/SystemRequirements.tsx`. Màn < 640 px mỗi mục một khối có nhãn. Lưu ý card tích hợp để dưới bảng.
- **Hỏi đáp** (Duy): quên mật khẩu → liên hệ Admin hoặc khôi phục qua Gmail; tay cầm / vô lăng và macOS → hiện chưa có, dự kiến trong các bản sau; bỏ câu "Điểm được chấm thế nào?" (còn 8 câu).
- **Cảnh quay**: bỏ nút chọn F16D / F4D — F16D (kéo đẩy tàu bay) ở trên, cuộn xuống tới F4D (chở hàng bằng đoàn dolly); mỗi xe có tiêu đề, khung clip và 3 cảnh riêng (`VehicleScenes`), mỗi khung chỉ tải / phát clip khi hiện trên màn hình.
- **Bỏ mục Giảng viên** (`Instructors`, ảnh `images/portal`, `MEDIA.portal`) và **dải số liệu** (`Stats`: 2 xe, 19 kịch bản, 10 bài luyện tập, 6 điều kiện); điều hướng còn 6 mục.

**Kiểm tra**: `npm run lint`, `npm run build` sạch; trình duyệt 1440 × 900: bảng cấu hình, Cảnh quay F16D rồi F4D (clip F4D phát khi cuộn tới), điều hướng không còn Giảng viên; 390 × 844: bảng thành khối, không cuộn ngang. Console chỉ có 502 của `/api` (không chạy Backend).
**Chưa kiểm**: điện thoại thật; khôi phục mật khẩu qua Gmail mới chỉ ghi trên landing — Backend / Launcher chưa có chức năng này.
**Ảnh hưởng Agent-Rules**: 01 §8; 03.

### 2026-11-22 · WEB-LANDING-V3 · Clip nền đầu trang, ảnh Hoạt động, mục Giảng viên, Hỏi đáp

**Đã làm** (nhánh `feature/WEB-LANDING-V3-hero-hoat-dong-portal-faq`, tách từ WEB-SCENES — merge sau PR #54; Duy 22/11 làm theo đề xuất)

- **Đầu trang**: clip nền 12 s ghép từ 6 cảnh quay (`HeroBackdrop`, `MEDIA.hero`), mờ và tối dần về phía chữ; chỉ màn ≥ 768 px (điện thoại giữ ảnh tĩnh), dừng khi khuất màn hình, giảm chuyển động thì ảnh tĩnh. 2,4 MB.
- **Hoạt động**: mỗi thẻ có ảnh chụp trong Unity — Tìm hiểu xe (F16D xem 360°), Học quy trình (G-07), Luyện tập (HUD lái F16D), Bài được giao (thẻ kết quả S-06); phóng nhẹ khi rê chuột.
- **Giảng viên** (`Instructors`, `#giang-vien`): 3 màn Portal trong khung trình duyệt (soạn bài nhiều giai đoạn, quy tắc chấm điểm, kết quả cả lớp) chọn bằng nút bên trái + 3 thẻ vai trò Instructor / Training Manager / Admin.
- **Hỏi đáp** (`Faq`, `#hoi-dap`, cuối trang): 9 câu — cấu hình máy (theo trang Hướng dẫn của Launcher), laptop giật, mạng, tài khoản, quên mật khẩu, tay cầm, macOS, cách chấm điểm, cập nhật; thẻ `details` gốc, mở bằng bàn phím.
- Điều hướng: thêm Giảng viên, Hỏi đáp, bỏ Bắt đầu (vẫn trên trang); thanh điều hướng đủ từ 1200 px, nhỏ hơn dùng nút menu (7 mục ở 1024 px bị xuống dòng).

**Kiểm tra**: `npm run lint`, `npm run build` sạch; trình duyệt 1440 × 900: clip nền phát (1600 px), 4 ảnh Hoạt động, đổi 3 màn Portal, Hỏi đáp mở / đóng; 1024 px dùng nút menu, 1280 px điều hướng một dòng; 390 px không cuộn ngang ở Hoạt động, Giảng viên, Hỏi đáp.
**Chưa kiểm**: điện thoại thật; ảnh Portal là bản mock với dữ liệu mẫu (thay bằng ảnh Portal thật khi có dữ liệu lớp thật nếu muốn).
**Ảnh hưởng Agent-Rules**: 01 §8 (clip nền, ảnh Hoạt động, Giảng viên, Hỏi đáp, điều hướng 1200 px); 03.

### 2026-11-22 · WEB-SCENES · Mục Cảnh quay: kéo đẩy và chở hàng, đường dẫn media có mã băm

**Đã làm** (nhánh `feature/WEB-SCENES-canh-keo-day-cho-hang`; Duy 22/11: thêm cảnh kéo đẩy và chở hàng của 2 xe, mỗi xe 3 cảnh anim; web đẹp, nét, không răng cưa)

- **Mục Cảnh quay** (`Showcase`, `#canh-quay`, sau Hoạt động, thêm vào điều hướng): chọn xe F16D (kéo đẩy tàu bay) / F4D (chở hàng bằng đoàn dolly), khung 16:9 lớn phát clip đang chọn kèm tên + mô tả cảnh, dưới là 3 cảnh có ảnh thu nhỏ và thanh tiến độ; hết clip tự sang cảnh kế. Chỉ tải clip đang chọn khi khung hiện trên màn hình (`preload="none"`, IntersectionObserver), ra khỏi màn hình thì dừng; giảm chuyển động chỉ hiện ảnh tĩnh.
- **6 clip quay trong Unity** trên vật diễn của trailer Main Menu (`MenuShowreel`): F16D đẩy lùi A320 — toàn cảnh, cận cần kéo + càng mũi, ban đêm; F4D kéo 3 dolly chở container LD3 — chạy ngang, đoàn chạy tới, dưới mưa. Khung 2560 × 1440 thu nhỏ lanczos về 1920 × 1080 (siêu lấy mẫu, cạnh không răng cưa), H.264 CRF 20, lặp liền 5,5 s; poster WebP 1920 px + ảnh thu nhỏ 480 px.
- **Đường dẫn media có mã băm** (`media()` trong `shared/constants/media.ts`, `__MEDIA_HASHES__` tính trong `vite.config.ts` từ nội dung từng file `public/media`): mọi ảnh / clip / model đi kèm `?v=<8 ký tự>`. Lý do: 22/11 ảnh F16D mới trùng tên ảnh cũ, Cloudflare (`max-age=14400`) vẫn trả ảnh xe thật cũ dù VPS đã có ảnh mới.

**Kiểm tra**: `npm run lint`, `npm run build` sạch; trình duyệt 1440 × 900: clip 1920 px phát khi cuộn tới, đường dẫn có `?v=`, đổi F16D / F4D, hết clip tự sang cảnh kế, thanh tiến độ chạy; 390 × 844: chữ nằm dưới clip, không cuộn ngang. Console chỉ có 502 của `/api` (mock chưa chạy).
**Chưa kiểm**: tải 6 clip (15 MB, chỉ tải clip đang chọn) trên mạng chậm; Safari / iPhone thật.
**Ảnh hưởng Agent-Rules**: 01 §8 (mục Cảnh quay, đường dẫn media qua `MEDIA` có `?v=`); 03.

### 2026-11-22 · WEB-MEDIA-UNITY · Ảnh và clip landing lấy từ Unity, bỏ SHA ở Tải về, model 3D nét hơn

**Đã làm** (nhánh `feature/WEB-MEDIA-UNITY-anh-unity-3d-net`; Duy 22/11: đổi các ảnh, mở Unity chụp và lấy các anim trong Unity; phần tải bỏ mã SHA; model 3D tăng chất lượng)

- **Ảnh 2 xe**: chụp trong Unity (cảnh lái thử F16D / F4D), nền trong suốt, cắt sát, WebP 1400 px — F16D chéo trước / trước / hông / sau, F4D chéo trước / hông. Thay ảnh đội xe thật. F4D bỏ khung ảnh nền bãi đỗ, dùng cùng kiểu tách nền + nút chọn góc như F16D (`Vehicles.tsx` `VehicleMedia`). Đầu trang: nhãn chờ 3D "Ảnh thật" → "Ảnh mô phỏng".
- **Mục Điều kiện**: 6 hình vẽ CSS (mặt trời / trăng, mưa rơi, sương trôi) thay bằng 6 clip quay trong Unity trên cùng tuyến đẩy lùi A320 (`Apron_F16D_Towing`, `ApronWeatherController.Apply`, đèn pha + đèn xoay khi đêm / mưa / sương), 3,5 s lặp liền, 960 × 540, 230 – 420 KB; poster WebP. `ConditionClip`: chỉ phát khi thẻ hiện trên màn hình (IntersectionObserver), `preload="none"`, giảm chuyển động thì ảnh tĩnh. Bỏ CSS cảnh minh hoạ.
- **Tải về**: bỏ khối "SHA-256 để đối chiếu file tải về" + nút Chép (Launcher tự kiểm gói khi cập nhật). Trường `sha256` của API giữ nguyên.
- **Model 3D**: dựng lại `f16d.glb` / `f4d.glb` từ FBX Unity bằng Blender 5.2 — texture 2048 px (cũ 1024) WebP 90, Draco lượng tử hoá vị trí 16 / pháp tuyến 12 / UV 14 bit (cũ 14 / 10 / 12): F16D 3,5 → 6,4 MB, F4D 1,8 → 2,4 MB, giữ đủ tam giác. `VehicleStage`: lọc dị hướng tối đa cho texture, độ nét tới 2×, môi trường phản chiếu 512, bóng 1024. `build_glb.py` mặc định 2048.
- `MEDIA` thêm `vehicles.f4d.front34`, `conditions`; `public/media/README.md` ghi cách chụp / quay / xuất.

**Kiểm tra**: `npm run lint`, `npm run build` sạch; trình duyệt 1440 × 900 (bản mock): 6 clip đang phát (`paused=false`, 960 px), Phương tiện 2 xe tách nền + nút góc, Tải về không còn SHA, model 3D mới nạp ("Kéo để xoay"), console không lỗi.
**Chưa kiểm**: màn điện thoại; tốc độ tải model 6,4 MB trên mạng chậm (vẫn có ảnh chờ).
**Ảnh hưởng Agent-Rules**: 01 §8 (landing: media lấy từ Unity, Điều kiện dùng clip, không hiện SHA); 03.

### 2026-11-20 · WEB-LANDING-V2 · Landing thiết kế lại: nền tối + vàng, 3D hai xe, ảnh thật

**Đã làm** (Duy 20/11: thiết kế lại, dùng ảnh thật 2 xe, hiệu ứng / animation, tương phản cao, đơn giản hiện đại; làm 3D luôn; chọn nền tối + vàng, chỉ landing):

- Bảng màu tối `--lp-*` (tokens.css, phạm vi `html[data-landing]`), Portal không đổi.
- Hero: tiêu đề 3 dòng, CTA vàng, số liệu nhanh; khung **3D** `VehicleStage` (three + @react-three/fiber + drei, chunk lazy 989 KB / 270 KB gzip): model **xuất từ chính FBX của Unity** (khớp 100 % vật liệu URP), xoay chậm, kéo để xoay, vòng sáng vàng, bóng đổ, ánh sáng dựng bằng Lightformer (không tải HDR); đổi F16D / F4D; poster ảnh thật lúc chờ; màn < 768 px bấm mới tải; WebGL lỗi giữ ảnh; dừng vẽ khi khuất. Dải sọc cảnh báo chạy + chữ chạy dưới hero.
- Phương tiện: ảnh thật (F16D 4 góc tách nền có nút đổi góc, F4D trong khung), trôi theo cuộn; thông số, 9 / 10 bài học theo mã G-0n / T-0n, giáo trình; "Xem mô hình 3D" đưa về hero và đổi xe.
- Hoạt động (Tìm hiểu xe, Học quy trình, Luyện tập, Bài được giao), dải số vàng đếm lên (2 xe, 19 kịch bản, 10 bài luyện tập, 6 điều kiện), Điều kiện (6 ô có cảnh CSS động: mưa, sương, sao), Bắt đầu (3 bước, đường nối tự kẻ), Tải về, header (trong suốt → nền mờ khi cuộn, nút Portal + Tải Launcher), footer.
- Nội dung sửa theo baseline v7.0 (bỏ "12 kịch bản", "Thử thách", "Lái tự do", "A321").
- Bỏ màn hình chờ, công tắc ngày / đêm, trailer, video hero Pexels (−20 MB media); xoá component cũ (About, StepsBand, Modes, HeroCard, HeroScene, RoutePanel, DayNightToggle, PageLoader, TrailerModal, Eyebrow, introContext).
- `tools/vehicles-3d/` (trích vật liệu Unity + script Blender xuất GLB), README media ghi nguồn ảnh / model.

**Quyết định**: model lấy từ Unity thay vì dựng mới (đúng xe trong bản mô phỏng). Draco decoder tự host. Không dùng `Environment preset` của drei (tải HDR từ CDN).
**Kiểm tra**: typecheck, lint 0 warning, build. Ảnh Edge chạy ẩn (SwiftShader) bản build 1440 × 900 và 390 × 844: hero F16D / F4D 3D hiện đúng texture, mọi mục; không cuộn ngang ở 390 px; console chỉ có 502 của `/api` (máy không chạy Backend). Chưa thử trên máy yếu / điện thoại thật.
**Ảnh hưởng Agent-Rules**: 01 §2 (thư viện 3D), §8 (phong cách landing); 03.

### 2026-11-20 · WEB-LANDING · Yêu cầu máy trên landing: bàn phím và chuột

**Đã làm**: phần Tải Launcher của landing ghi "Bàn phím và chuột" thay cho tay cầm Xbox (XInput) và vô lăng — đúng SRS NFR-03 (chỉ bàn phím + chuột). Bản build này đưa lên VPS: landing ở `https://agvs.hisoft.vn`, Portal ở `https://agvs-portal.hisoft.vn` (Backend PR #139).
**Kiểm tra**: eslint + prettier sạch; `npm run build` thành công (dist 22 MB).
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-17 · WEB-LOGO · Dùng hai logo thật: AGVS (hệ thống / mô phỏng) và Launcher

**Đã làm**: `shared/components/BrandLogos.tsx`: `SimulationLogo` (3 path từ SVG logo AGVS gốc, `currentColor`, 1em) thay `LogoMark`
(hình máy bay vẽ tạm) ở navbar, menu, footer, màn tải; Portal (thay chấm màu) và trang đăng nhập Portal có logo AGVS; favicon đổi
sang logo AGVS trên nền navy. `LauncherLogo` (ảnh `MEDIA.brand.launcher`, cùng file với Launcher) ở ghi chú "Đăng nhập bằng tài
khoản do Instructor cấp" và ô các bước ở hero. Bỏ `LogoMark`.
**Quyết định**: logo AGVS cho mọi chỗ đại diện hệ thống, logo Launcher chỉ ở chỗ nói về Launcher. Khu tải Launcher
(`DownloadSection.tsx`) chưa gắn logo Launcher vì file đang có thay đổi chưa commit của Duy.
**Kiểm tra**: lint 0 warning, build; ảnh Edge chạy ẩn 1440×900: landing (navbar, ghi chú, ô các bước), màn tải, đăng nhập Portal.
**Ảnh hưởng Agent-Rules**: 01 §8 (hai logo); 03.

### 2026-11-16 · WEB-10 (#33, phần còn lại) · W-15 bản phát hành: danh sách, phát hành bản mới, thu hồi

**Đã làm**: Sinh lại type từ contract.15. Feature `releases` (route `/portal/releases`, chỉ Admin). W-15: bảng lịch sử Simulation Client và Launcher (lọc ứng dụng giữ trên URL, phân trang 20), phiên bản và SHA-256 chữ mono, nhãn Đang phát hành / Đã thay bằng bản mới / Đã thu hồi, Bắt buộc, Chưa ký (Launcher), link tải gói, nút chép SHA-256.
Phát hành bản mới (UC-04): chọn ứng dụng, phiên bản X.Y.Z, gói cài, file `.sig` (bắt buộc với Launcher, BR-45), ghi chú mỗi ý một dòng, bắt buộc cập nhật; gửi multipart kèm thanh tiến độ, đang tải thì không đóng được hộp thoại; `VERSION_NOT_GREATER` → MSG-29 ở ô Phiên bản. Thu hồi (UC-05) bản đang phát hành có xác nhận; `NO_PREVIOUS_RELEASE`, `INVALID_STATE` báo bằng toast.
**Quyết định**: upload không đặt timeout (gói Simulator cỡ GB). Chữ ký đọc nội dung file `.sig` trên trình duyệt rồi gửi dạng chuỗi như hợp đồng.
**Kiểm tra**: lint 0 warning · build · format sạch. Backend .NET thật (nhánh BE-07, PR AGVS-Backend #134): danh sách 4 bản; bỏ trống → lỗi đúng ô; 1.0.0 (không lớn hơn) → MSG-29; 1.1.0 + ghi chú → phát hành, 1.0.0 thành Đã thay; thu hồi 1.1.0 → 1.0.0 phát hành lại; thu hồi Launcher 0.1.0 (một bản) → báo không có bản trước, hộp xác nhận còn mở; Launcher thiếu `.sig` → báo đúng ô; 390px không cuộn ngang.
**Ảnh hưởng Agent-Rules**: 01 §4 (feature `releases`); 03.

### 2026-11-12 · WEB-10 (#33, một phần) · W-02 số liệu trang chủ, W-14 nhật ký hệ thống

**Đã làm**: W-02: `useDashboard` (feature `portal`) điền ô số liệu theo vai trò từ `GET /dashboard` (khoá trong `dashboardTiles.ts`); thông báo bài tập bị trả lại kèm lối tắt (MSG-52); danh sách phiên tập gần đây mở W-13.
W-14 (feature `audit`, route `/portal/audit-logs`, chỉ Admin): bảng nhật ký 50 dòng / trang, lọc người thực hiện, hành động (27 hành động có nhãn tiếng Việt), loại đối tượng, khoảng ngày (to < from → MSG-31, quá 12 tháng → MSG-07; mặc định Backend lấy 7 ngày), Chi tiết (JSON, không chứa mật khẩu / token theo Backend), Xuất CSV theo đúng bộ lọc (422 `EXPORT_TOO_LARGE` → MSG-48).
**Chưa làm — W-15 (bản phát hành)**: làm ngày 16/11 khi Backend có API (BE-07).
**Quyết định**: `useUsers` export từ feature `users` cho bộ lọc người thực hiện. Ô "Loại đối tượng" là ô chữ (hợp đồng chưa liệt kê danh sách loại).
**Kiểm tra**: lint 0 warning · build · format sạch. Backend giả (Node, ngoài repo): RS-01 số liệu, MSG-52, mở phiên từ W-02, Instructor bị chặn khỏi W-14, RS-11 phân trang + lọc + chi tiết, MSG-31, MSG-07, RS-12 xuất CSV gửi đúng bộ lọc, MSG-48, 390px không cuộn ngang W-02 và W-14. **Chưa** chạy với Backend .NET thật.
**Ảnh hưởng Agent-Rules**: 01 §4 (feature `audit`); 03.

### 2026-11-12 · WEB-09 (#32) · W-12 kết quả học viên + xuất file, W-13 chi tiết phiên + nhận xét

**Đã làm**: Sinh lại type từ contract.14. Feature `results` (route `/portal/results`, `/sessions/:id`; Training Manager + Instructor). W-12: bộ lọc lớp, học viên (theo thành viên của lớp đã chọn), bài, kết quả, khoảng ngày (to < from báo lỗi và khoá xuất), sắp xếp; bộ lọc giữ trên URL.
Ô tổng hợp (số học viên, điểm trung bình, tỉ lệ đạt theo bài, lỗi hay gặp), bảng kết quả phân trang (nhãn Đạt / Chưa đạt / Nộp trễ), bảng "Đang tập" làm mới 30 giây (BR-41), Xuất CSV / PDF theo đúng bộ lọc (422 `EXPORT_TOO_LARGE` đọc từ thân Blob).
W-13: thông tin phiên, điểm từng giai đoạn, dòng thời gian lỗi lọc theo mức độ (điểm trừ và lời nhắc do Backend tính), đường chạy vẽ SVG kèm điểm vi phạm theo bộ lọc, nhận xét ≤ 1.000 ký tự (để trống = xoá).
**Quyết định**: `saveBlob` chuyển lên `shared/utils/files.ts` (users re-export). Đường chạy lấy `everyNth=5`. Type sinh ra làm mất `penalty` khi giao hai kiểu mảng `violations` nên ép về `SessionViolation[]` ở một chỗ.
**Cần chốt với Backend**: `TraineeResult` không có `sessionId` nên dòng W-12 chưa mở được W-13; hiện W-13 mở từ bảng "Đang tập" (và từ phiên gần đây ở W-02 khi làm WEB-10). Đề xuất thêm `lastSessionId` vào `TraineeResult`.
**Kiểm tra**: lint 0 warning · build · format sạch. Backend giả (Node, ngoài repo): lọc, ô tổng hợp, khoảng ngày sai, xuất CSV / PDF tải đúng file và gửi from / to ISO, W-13 điểm / timeline / lọc mức độ / bản đồ, nhận xét lưu và còn sau tải lại, quá 1.000 ký tự, phiên lạ báo lỗi, 390px không cuộn ngang. **Chưa** chạy với Backend .NET thật (nội dung CSV / PDF).
**Ảnh hưởng Agent-Rules**: 01 §4 (feature `results`); 03.
**Gợi ý cho người làm tiếp**: WEB-10 dùng `recentSessions` của `/dashboard` để mở `/portal/results/sessions/:id`.

### 2026-11-12 · WEB-08 (#31) · W-10 lớp học, P-11 tạo / sửa lớp, W-11 chi tiết lớp + giao bài, P-12 giao bài

**Đã làm**: Feature `classes` (route `/portal/classes`, `/:id`; Training Manager + Instructor). W-10: bảng lớp phân trang, tìm theo tên, lọc trạng thái (giữ trên URL), Tạo lớp, Sửa, Mở lớp. P-11: tên lớp (MSG-06, MSG-07, trùng → MSG-08), mô tả, mở / đóng nhận thành viên; tạo xong vào thẳng chi tiết lớp.
W-11: mã lớp lớn kèm Chép mã và Tạo mã mới (xác nhận, mã cũ hết hiệu lực), Lưu trữ lớp (xác nhận, khoá mọi nút sửa); bảng học viên với Thêm học viên (dán danh sách, tách theo dòng / phẩy / chấm phẩy, tối đa 500; kết quả MSG-32 kèm lý do từng tên bị bỏ qua) và Xoá khỏi lớp;
bảng bài đã giao (hạn nộp, đạt / học viên, trạng thái). P-12 Giao bài: chọn bài READY / PUBLISHED, hạn nộp tuỳ chọn phải ở tương lai (MSG-31); `CLASS_EMPTY`, `EXERCISE_NOT_READY` (MSG-55), `DUPLICATE` hiện đúng ô; Đổi hạn; Huỷ giao có xác nhận.
**Quyết định**: chi tiết lớp là trang riêng thay vì hộp thoại vì có hai bảng. `useAssignableExercises` (feature `exercises`, export qua index) gộp hai truy vấn READY + PUBLISHED. Nhánh tách từ `feature/WEB-07-duyet-bai`, merge sau #40 – #42.
**Kiểm tra**: lint 0 warning · build · format sạch. Backend giả (Node, ngoài repo): CL tạo / trùng tên / rỗng, MSG-32 (2 thêm, 1 bỏ qua), hạn quá khứ, giao, đổi hạn, huỷ, xoá học viên, mã mới, lưu trữ, lọc; 390px không cuộn ngang. **Chưa** chạy với Backend .NET thật.
**Ảnh hưởng Agent-Rules**: 01 §4 (feature `classes`); 03.
**Gợi ý cho người làm tiếp**: tìm học viên theo tên (thay vì dán tên đăng nhập) cần endpoint danh sách học viên mà vai trò Instructor được gọi; hợp đồng hiện chưa có.

### 2026-11-12 · WEB-07 (#30, #23) · W-09 hàng chờ duyệt, P-10 duyệt bài, Publish / Withdraw / Retire

**Đã làm**: Trong feature `exercises`. W-09 (`/portal/reviews`, chỉ Training Manager): bảng bài PENDING cũ nhất trước (`GET /exercise-reviews`), phân trang, nút Xem xét. P-10 là hộp thoại: thông tin bài, từng giai đoạn
(kịch bản, tuyến, giáo trình, sự cố), bảng quy tắc chấm điểm và điều kiện hoàn thành, khối "Thay đổi so với bản trước" (so với phiên bản liền trước: tên, mục tiêu, môi trường, số giai đoạn, kịch bản, tuyến, thời tiết,
sự cố, điểm trừ từng quy tắc; bản đầu tiên báo không có bản trước). Duyệt → READY; Trả lại cần lý do ≥ 10 ký tự (MSG-51); bài đã được quyết định trước đó (422 `INVALID_STATE`) báo đóng hộp thoại để tải lại.
W-07: Training Manager có Đăng bài (READY → PUBLISHED), Rút bài (PUBLISHED → READY), Ngừng dùng (READY / PUBLISHED → RETIRED) kèm hộp xác nhận; Ngừng dùng cảnh báo sẽ đóng các bài giao còn mở (MSG-61). Bài định sẵn không có các nút này.
Tác giả mở bài bị trả lại thấy khung lý do ở đầu W-08 (MSG-52).
**Quyết định**: dùng `currentApprovedVersionId` của danh sách làm đích Publish / Withdraw / Retire (không phải tải chi tiết từng bài). MSG-61 hiện như cảnh báo trong hộp xác nhận vì hợp đồng không có lỗi riêng khi còn bài giao (Backend tự đóng).
Chưa làm: thông báo cho tác giả ở W-02 (MSG-52 mới chỉ ở W-08; `Dashboard` chưa có số bài bị trả lại — thuộc WEB-10 #33), nút "Chạy thử trong Unity".
**Kiểm tra**: lint 0 warning · build · format sạch. Backend giả (Node, ngoài repo): W-09 hiện 2 bài; P-10 hiện thay đổi thời gian và điểm trừ so với v1; EM-08 duyệt; EM-09 lý do ngắn → MSG-51; EM-10 trả lại; hàng chờ rỗng; Publish → Withdraw → Retire
đủ toast và trạng thái; bài định sẵn không có nút; Giảng viên không thấy menu và nút, vào `/reviews` bị chặn, thấy lý do trả lại ở W-08; 390px không cuộn ngang. W-07/W-08 (#29) chạy lại 25/25. **Chưa** chạy với Backend .NET thật.
**Ảnh hưởng Agent-Rules**: 01 §4; 03.
**Gợi ý cho người làm tiếp**: WEB-10 (#33) thêm số bài bị trả lại / chờ duyệt vào W-02 từ `/dashboard`.

### 2026-11-12 · WEB-06 (#29) · W-07 danh sách bài tập, W-08 soạn bài 5 bước

**Đã làm**: Feature `exercises` (route `/portal/exercises`, `/new`, `/:id/edit`; Training Manager + Instructor). W-07: bảng bài tập phân trang, tìm theo tên / mã, lọc xe và trạng thái (giữ trên URL),
Tạo bài tập, Sửa / Xem, Nhân bản (BR-39; bài định sẵn chỉ Xem + Nhân bản). W-08 năm bước: (1) tên, xe, mục tiêu, quy trình tham chiếu — xe chỉ để lọc kịch bản, không gửi lên; (2) chọn kịch bản ACTIVE của xe
theo nhóm bài, xem trước tuyến / bước / sự cố rồi thêm, mỗi giai đoạn chỉnh điểm xuất phát, động cơ, đang kéo, tuyến, bước bắt buộc, sự cố + trigger, thời tiết bắt đầu và đổi thời tiết giữa chừng, sắp thứ tự bằng
nút lên / xuống; (3) ban ngày / đêm, thời gian, giới hạn tốc độ (trần = vùng cao nhất của các kịch bản đã chọn), ngưỡng đạt; (4) quy tắc chấm điểm và điều kiện hoàn thành từng giai đoạn, điểm trừ nằm trong khoảng
của score_rules, quy tắc va chạm tàu bay khoá (BR-16); (5) xem lại, kết quả kiểm tra MSG-49 của Backend. Lưu nháp tạo bài ở lần đầu (`POST /exercises`) rồi `PUT /exercises/{id}/draft` kèm `rowVersion`;
bản READY / PUBLISHED / RETURNED lưu thành phiên bản nháp mới (BR-20); bài PENDING hoặc của người khác chỉ xem. Nộp duyệt kiểm tra `validate` trước, hỏi xác nhận, toast MSG-50.
Lỗi Backend: `DUPLICATE` → MSG-08 ở bước 1, `CONCURRENT_EDIT`, `INVALID_STATE`, `STAGES_VEHICLE_MISMATCH` → MSG-71, `VALIDATION_FAILED` nhảy về đúng bước.
**Quyết định**: thay kéo thả bằng nút lên / xuống (dễ dùng bàn phím, không thêm thư viện). Form dựng sau khi dữ liệu nạp xong (không đồng bộ state bằng effect) và giữ nguyên khi lưu lần đầu để không mất bước đang đứng.
Chưa làm: Publish / Withdraw / Retire, duyệt bài (W-09, P-10) — task #30.
**Kiểm tra**: lint 0 warning · build · format sạch. Backend giả (Node, ngoài repo) dựng đúng hợp đồng: W-07 hiện bài định sẵn (Xem + Nhân bản); EM-02 MSG-06; EM-03 MSG-71; EM-04 / EM-06 MSG-64; EM-05 MSG-54;
EM-01 tạo → lưu nháp MSG-09 → nộp MSG-50 → Chờ duyệt; bài chờ duyệt chỉ xem; EM-07 MSG-08; WF-01 nhân bản bài định sẵn rồi nộp thiếu quy tắc → MSG-49 liệt kê; 390px không cuộn ngang ở các bước 1, 2, 4.
**Chưa** chạy với Backend .NET thật (ranh giới khoảng, BR-20 snapshot).
**Ảnh hưởng Agent-Rules**: 01 §4 (feature `exercises`); 03.
**Gợi ý cho người làm tiếp**: #30 thêm màn duyệt W-09 / P-10 và nút Publish / Withdraw dùng `exercisesKeys` và `ExerciseVersion` từ feature này.

### 2026-11-12 · WEB-05 (#28) · W-06 cấu hình mô phỏng: thời tiết, quy tắc chấm điểm, giới hạn tốc độ

**Đã làm**: Feature `simulation-settings` (route `/portal/simulation-settings`, chỉ Training Manager), 3 tab giữ trên URL (`?tab=`).
Thời tiết (SRS 3.5.2): bảng preset, thêm / sửa (tên duy nhất MSG-08 đúng ô, tầm nhìn 50–10.000 m và ma sát 0,30–1,00 MSG-07, mưa / sương bắt buộc
cường độ, trời quang không có), ngừng dùng / dùng lại; preset đang dùng trong bài READY / PUBLISHED → 422 `IN_USE` hiện MSG-65 kèm số bài (`details[field=count]`).
Quy tắc chấm điểm (3.5.3): 15 loại lỗi với điểm trừ mặc định, tối thiểu, tối đa, cờ nghiêm trọng (va chạm tàu bay / người luôn bật, BR-16), ngưỡng đạt và giới hạn
thời gian (mặc định / tối thiểu / tối đa); kiểm tra 0 ≤ tối thiểu ≤ mặc định ≤ tối đa ≤ 100 trước khi gửi (MSG-07), nút Lưu chỉ bật khi có thay đổi.
Giới hạn tốc độ (3.5.4): bảng theo xe và vùng, giới hạn 1–40 km/h (MSG-07), nguồn giáo trình bắt buộc (MSG-06), dung sai quá tốc 1–5 giây; lưu xong làm mới danh sách kịch bản
vì Backend hạ vùng tốc độ riêng của kịch bản. Lỗi `VALIDATION_FAILED` của Backend đặt đúng ô. Sửa `DataTable` (`min-w-0`) để bảng rộng cuộn trong khung ở 390px.
**Quyết định**: dùng ô nhập dạng chuỗi rồi đổi sang số khi gửi (cho phép nhập "0,8" kiểu Việt Nam). Ô nghiêm trọng của va chạm tàu bay không đăng ký với form
vì react-hook-form coi ô disabled là `undefined`, làm nút Lưu luôn bật. Dùng lại cùng `PUT /weather-presets/{id}` cho ngừng dùng (hợp đồng không có endpoint riêng).
**Kiểm tra**: lint 0 warning · build qua · format sạch. Backend giả (Node, ngoài repo) dựng đúng hợp đồng: RS-05 thêm preset → MSG-09 và có trong bảng, trùng tên → MSG-08;
RS-06 tầm nhìn 20 m / ma sát 1,20 → MSG-07; RS-07 ngừng dùng preset đang dùng → MSG-65 "2 bài", vẫn Đang dùng; RS-08 đổi điểm trừ quá tốc 15 → MSG-09, giữ sau tải lại;
RS-09 tối thiểu 30 > tối đa 20 → MSG-07; RS-10 đổi giới hạn đẩy lùi 4 km/h + nguồn → MSG-09; 41 km/h, thiếu nguồn, dung sai 9 → báo đúng ô; 390px không cuộn ngang cả 3 tab;
audit giả ghi PRESET_SAVED, SCORING_RULE_CHANGED, SPEED_LIMIT_CHANGED. W-03 chạy lại 33/33. **Chưa** chạy với Backend .NET thật (audit thật, ranh giới khoảng do Backend kiểm).
**Ảnh hưởng Agent-Rules**: 01 §4 (feature `simulation-settings`); 03.
**Gợi ý cho người làm tiếp**: WEB-06 (#29, W-07/W-08) dùng `useWeatherPresets` (lọc ACTIVE) và khoảng điểm trừ từ `useScoreRules` để kiểm tra BR-24 / MSG-64; chưa export từ `index.ts`, thêm khi cần.

### 2026-11-10 · WEB-03 (#26) · W-03 người dùng, P-06 tạo / sửa, P-07 import, đổi vai trò

**Đã làm**: Feature `users` (route `/portal/users`, chỉ ADMIN). W-03: bảng tài khoản phân trang 20 dòng, tìm theo họ tên /
tên đăng nhập / email, lọc vai trò và trạng thái, sắp xếp (mới tạo, họ tên, tên đăng nhập, đăng nhập gần nhất); bộ lọc giữ trên
URL; nhãn Đang khoá, Chờ đổi mật khẩu. Menu thao tác mỗi dòng: Sửa, Đổi vai trò, Cấp mật khẩu tạm, Vô hiệu hoá / Kích hoạt lại
(xác nhận MSG-10). P-06 tạo: tên đăng nhập BR-04, họ tên 2–100, email, vai trò, mật khẩu khởi tạo BR-05 (MSG-24, nút tạo ngẫu
nhiên); sửa: họ tên, email, trạng thái (tên đăng nhập, vai trò chỉ đọc). Trùng → MSG-08 đúng ô theo `details[].field`, form giữ
nguyên. Admin đang hoạt động cuối cùng (422 `LAST_ADMIN`) → MSG-25. Đổi vai trò: chọn vai trò mới + lý do → xác nhận MSG-69.
Mật khẩu tạm hiện một lần kèm hạn, có nút chép; đóng là mất. P-07: tải mẫu XLSX / CSV, chọn .csv / .xlsx ≤ 5 MB (kiểm trên
trình duyệt, lỗi của cả file từ `details[field=file]` → MSG-28), xem trước từng dòng kèm lỗi, nút tạo khoá khi không có dòng
hợp lệ (BR-31), xác nhận → MSG-32 và tải file kết quả CSV (họ tên, tên đăng nhập, mật khẩu khởi tạo). Thêm `formatDateTime`.
**Quyết định**: Nhánh tách từ `feature/WEB-04-xe-kich-ban` (PR #36) để dùng lại `MessageDialog`, `describeApiError`, sonner…
— merge sau #36. File kết quả import tạo ở trình duyệt vì API trả mật khẩu khởi tạo một lần trong JSON; CSV có BOM, chặn
công thức Excel như `CsvText` của Backend. Upload gửi `multipart/form-data` ghi đè header JSON mặc định của `http` (nếu không
axios đổi FormData thành JSON).
**Kiểm tra**: lint 0 warning · build qua. Backend giả (Node, ngoài repo) dựng đúng hợp đồng /users: AR-10 tạo → MSG-09, có trong
danh sách, Chờ đổi mật khẩu; AR-11 trùng tên đăng nhập (khác hoa thường) và trùng email → MSG-08 đúng ô, form còn mở; AR-12 vô
hiệu hoá / đổi vai trò admin cuối → MSG-25; AR-13 mật khẩu tạm hiện một lần, đóng là mất, tài khoản hết khoá; AR-14 file 3 dòng
đúng + 1 sai → xem trước đánh dấu dòng 5, tạo 3, MSG-32, file kết quả 3 dòng có BOM; AR-15 file .txt và sai tiêu đề → MSG-28,
nút tạo bị khoá; AR-16 Giảng viên → Quản lý đào tạo hiện đúng câu MSG-69 rồi đổi trong bảng; tìm, lọc, sang trang 2, sửa và
vô hiệu qua P-06, kích hoạt lại. Console chỉ có các mã 401/409/422/400 mong đợi. 390px không cuộn ngang, 1440px. **Chưa** chạy
với Backend .NET thật (import XLSX thật, audit, thu hồi phiên khi đổi vai trò).
**Ảnh hưởng Agent-Rules**: 01 §4 (feature `users`); 03.
**Gợi ý cho người làm tiếp**: chạy lại AR-10..AR-16 với Backend thật; lần đăng nhập đầu bắt đổi mật khẩu là WEB-02 (#25, PR #35).

### 2026-11-10 · WEB-04 (#27) · W-04 Xe + P-08 bộ phận, W-05 kịch bản + P-09

**Đã làm**: Sinh lại type từ hợp đồng mới (Backend develop 6c132c6). Feature `vehicles`: W-04 chọn xe, tab Thông tin (mã,
nhóm, asset 3D, giáo trình chỉ đọc; tên, hãng, bảng thông số key-value có đơn vị + mục giáo trình, hướng dẫn), Ngừng dùng
(xác nhận MSG-10; xe cuối cùng đang dùng → MSG-27, chặn ngay trên Portal và xử lý cả 422 `LAST_ACTIVE_VEHICLE`) / Dùng lại;
tab Bộ phận + P-08 thêm / sửa / xoá, trùng highlight key → MSG-08 (kiểm trên form, không phân biệt hoa thường, và 409
`DUPLICATE`), cảnh báo khi highlight key mới / đổi vì Portal không đọc được model 3D. Feature `scenarios`: W-05 lọc theo xe /
nhóm / trạng thái (giữ trên URL), không có nút thêm kịch bản, chỉ Sửa / Sự cố / Ngừng dùng / Dùng lại; P-09 sửa mô tả, câu
hướng dẫn + mục giáo trình của từng bước, giới hạn vùng tốc độ (trần = giới hạn hệ thống của xe ở `/maps`, MSG-07), dung sai
hoàn thành; thông tin cố định, mục tiêu và thực thể tham gia chỉ đọc (BR-09, BR-35); hộp Sự cố chọn trong danh mục `/faults`
theo xe, trigger mặc định + thời gian phản ứng (1–120 giây); bỏ sự cố đang dùng → 422 `IN_USE` báo tên sự cố; ngừng dùng
kịch bản đang dùng → MSG-66 kèm số bài (`details[field=count]`). Lưu xong toast MSG-09. Dùng chung: `MessageDialog`,
`StateBox`, `ActiveStatusBadge`, `apiErrors` (`describeApiError`, `fieldErrors`), `ui/{textarea,native-select,tabs,sonner}`.
`PortalApp` có bảng `PAGES` thay `ComingSoonPage`.
**Quyết định**: Thêm `sonner` (MSG-09 là toast, Portal chưa có) và `@radix-ui/react-tabs` (tab Thông tin / Bộ phận) — đều là
mảnh chuẩn của shadcn/ui. Ô chọn dùng `<select>` gốc (danh sách ngắn). Hai form (Sửa, Sự cố) cùng gọi `PUT /scenarios/{id}`:
mỗi form chỉ thay phần của nó, phần còn lại gửi lại y nguyên kèm `rowVersion`; 409 `CONCURRENT_EDIT` báo mở lại.
**Kiểm tra**: lint 0 warning · build qua · prettier sạch. Docker Desktop trên máy An không khởi động được (engine treo) nên
chưa chạy được Backend thật; thử bằng mock API tạm (Node, ngoài repo) dựng đúng hợp đồng và mã lỗi: VS-01 lưu → MSG-09,
tên trống → MSG-06; VS-02 ngừng F4D rồi F16D → MSG-27; VS-03 thêm bộ phận, bảng 2 → 3 dòng; VS-04 trùng key → MSG-08, form
giữ; VS-05 sửa câu hướng dẫn + dung sai → MSG-09, mở lại thấy giá trị mới; VS-06 vùng đẩy lùi 10 km/h (trần 5) → MSG-07;
VS-07 ngừng dùng S07 → MSG-66 "2 bài", vẫn Đang dùng; VS-08 không có nút thêm kịch bản, hàng chỉ Sửa / Sự cố / Ngừng dùng;
bộ lọc xe / nhóm / trạng thái; hộp Sự cố: bỏ sự cố đang dùng → báo `IN_USE`, thiếu bước / phản ứng 200 giây → lỗi, lưu
trigger theo bước. Console chỉ có 2 dòng 422 mong đợi. 390px và 1440px không cuộn ngang. **Chưa** chạy lại VS-01..08 với
Backend thật (audit VEHICLE_SAVED / SCENARIO_SAVED, client nhận dữ liệu mới, BR-20 giữ ảnh chụp bài đã duyệt).
**Ảnh hưởng Agent-Rules**: 01 §2 (sonner, tabs), §4 (feature `vehicles`, `scenarios`, `PAGES`), §8 (component dùng chung); 03.
**Gợi ý cho người làm tiếp**: chạy lại VS-01..08 với Backend thật khi có Docker; WEB-05 (#28, W-06) dùng lại `useVehicles`,
`ActiveStatusBadge`, `describeApiError`; các mục "Cần chốt với Backend (WEB-04)" ở trên.

### 2026-11-09 · WEB-02 (#25) · W-01 đăng nhập, W-02 trang chủ, P-13 hồ sơ + đổi mật khẩu

**Đã làm**: P-13 là hộp thoại `ProfileDialog` (feature `auth`) mở từ "Hồ sơ" ở header: họ tên, tên đăng nhập, email, vai
trò (chỉ xem) + đổi mật khẩu (`PUT /me/password`, nhận token mới cho phiên hiện tại). Kiểm tra BR-05 giống Backend (≥ 8 ký
tự, có chữ và số — MSG-24), nhập lại phải khớp, mật khẩu mới khác mật khẩu cũ; sai mật khẩu hiện tại → MSG-01; thành công →
MSG-09. `mustChangePassword` → hộp thoại tự mở, hiện MSG-20, không đóng được (Esc, bấm nền, nút X đều bị chặn), chỉ có Lưu
hoặc Đăng xuất. W-02: ô số liệu theo vai trò (khớp schema `Dashboard`, giá trị "—" chờ WEB-12) + lối tắt; 2 cột ở 390px.
Bỏ route `/portal/profile`.
W-01 (MSG-01/02/03/19/30, xoá ô mật khẩu, khoá nút 5 giây) đã làm ở WEB-01.
**Quyết định**: P-13 là pop-up theo SRS 3.2.3 ("The pop-up opens with the profile"), không phải trang riêng. Thông báo lỗi
field của `VALIDATION_FAILED` dùng message tiếng Việt Backend trả theo field.
**Kiểm tra**: lint 0 warning · build qua · backend giả: tài khoản mustChangePassword → hộp bắt buộc, Esc không đóng; bỏ
trống / mật khẩu yếu / không khớp báo đúng ô; sai mật khẩu hiện tại → MSG-01; đổi xong → MSG-09, đóng được, mở lại từ header;
đăng xuất từ hộp bắt buộc → `/login`; W-02 manager 390px không cuộn ngang; console không cảnh báo.
**Ảnh hưởng Agent-Rules**: 01 §7; 03.
**Gợi ý cho người làm tiếp**: WEB-12 thêm `dashboardApi` + `useQuery` và thay "—" trong `PortalHomePage`.

### 2026-11-09 · WEB-01 (#24) · Code base Portal: API client, đăng nhập, phân quyền, layout

**Đã làm**: `gen:api` + `mock` đọc hợp đồng `../AGVS-Backend/docs/api/openapi.yaml`, xoá `mock/openapi.yaml`, sinh lại type.
Vite proxy: `npm run dev` → `/api` tới Backend thật :5000; `npm run dev:mock` (mode `mock`) → `/api/v1` tới Prism; mọi mode
`VITE_API_URL=/api/v1`. `src/api/client.ts`: access token trong bộ nhớ, gắn Bearer, 401 → refresh bằng cookie `agvs_rt`
(một request dù nhiều 401 cùng lúc) rồi gửi lại, refresh hỏng → về `/login` với MSG-21; `isNetworkError`. Feature `auth`:
`AuthProvider` (khôi phục phiên khi tải trang), `RequireAuth` theo vai trò, trang `/login` (MSG-01/02/03/19/30, xoá ô mật
khẩu khi sai, khoá nút 5 giây khi mất mạng, chặn TRAINEE). Feature `portal`: layout sidebar theo vai trò (Table 7) + ngăn
kéo trên di động, header hồ sơ / đăng xuất, trang tổng quan tạm, trang "đang xây dựng" cho W-03…W-15, 403, 404.
Tailwind v4 + shadcn/ui (`src/components/ui`), react-hook-form + zod; dùng chung `DataTable`, `FormField`, `ConfirmDialog`.
**Quyết định**: route `/login` (theo 01 §7) và `/portal/*` chung một gốc lazy `PortalRoot` (một `AuthProvider`, CSS Portal);
không dùng preflight Tailwind, reset chỉ dưới `html.portal` để Landing không đổi; reset của `global.css` chuyển vào
`@layer reset`. Vai trò của menu và route guard lấy từ một chỗ (`features/portal/navigation.ts`). Màu cam nhấn là `brand`
vì `accent` của shadcn là màu hover. Đăng nhập lại sau khi hết phiên quay về đúng trang đang mở.
**Kiểm tra**: lint 0 warning · build qua · Prism mock: menu Admin 3 mục, vào màn TM → không có quyền, 404, đăng xuất, 390px
không cuộn ngang, 1440px · backend giả mô phỏng cookie xoay vòng (máy dựng không có dotnet/Docker): sai mật khẩu, trainee,
khoá 12 phút, về đúng trang định mở, cookie HttpOnly Path=/api/v1/auth, storage rỗng, tải lại vẫn đăng nhập, 3 request
hết hạn → 1 refresh, phiên bị thu hồi → MSG-21, đăng xuất xoá cookie, Backend tắt → MSG-19 · Backend .NET thật
(develop, Postgres Docker) trên máy An: admin / manager / instructor đúng menu, trainee 403 → MSG-30, sai mật khẩu → MSG-01,
tải lại giữ phiên (refresh 200), đăng xuất 204 → `/login`, console không lỗi JS. Gốc lazy có `hydrateFallbackElement` (hết cảnh
báo "No `HydrateFallback`" của React Router); refresh khi chưa đăng nhập trả 401 sau khi Backend sửa ở `fix/1.6-refresh-thieu-token-401`
(trước đó 400), Web xử lý như nhau.
**Ảnh hưởng Agent-Rules**: 01 §2, §3, §4, §7, §8; 03.
**Gợi ý cho người làm tiếp**: màn hình mới → feature riêng, export page qua index, thay `ComingSoonPage` trong `PortalApp`;
WEB-02 (#25) làm `mustChangePassword`, P-13, W-02.

### 2026-11-07 · 0.4 · Agent-Rules khớp baseline v7.0

**Đã làm**: 01 §1 nguồn nghiệp vụ v7.0 + contract.6; trạng thái bài tập Ready/Published, nút Publish/Withdraw ở W-07 (SRS 3.6.4).
**Quyết định** (Duy chốt 07/11): bài duyệt xong là READY; Training Manager publish thành PUBLISHED (thư viện luyện tập, không cần vào lớp) hoặc withdraw về READY (UC-49).
**Kiểm tra**: chỉ đổi tài liệu.
**Thay đổi hợp đồng API**: dùng contract.6.
**Ảnh hưởng Agent-Rules**: 01 §1; 03.

### 2026-11-03 · CB-2.3 · Chốt UI Portal: Tailwind + shadcn/ui

**Quyết định**: Portal dùng Tailwind CSS v4 + shadcn/ui giống AGVS_Launcher, bỏ kế hoạch MUI (chưa cài nên không phải
gỡ). Web và Launcher cùng React 19 + TypeScript 5.9 + Vite 8 + React Router 8 + TanStack Query 5, nay chung cả lớp UI →
dùng lại component, token và kinh nghiệm giữa hai repo. Landing giữ CSS Modules.
**Ảnh hưởng Agent-Rules**: 01 §2 (Style Landing, Style Portal), §8 (Portal); 03 bảng trạng thái, việc treo bundle.

### 2026-10-26 · 0.3 · Agent-Rules khớp SRS v6.5

**Đã làm**: 01 §1 (bỏ MongoDB, nguồn SRS v6.5 + hợp đồng chuẩn), §3, §5, §7 (hợp đồng chuẩn ở AGVS-Backend, mục Xác thực
Portal: cookie `agvs_rt`, access token trong bộ nhớ, cùng tên miền / Vite proxy, khoá tài khoản, đổi mật khẩu); 03 mục hợp
đồng API (đã chốt, việc còn lại cho CB-2.2 và W-08).
**Ảnh hưởng Agent-Rules**: 01 §1, §2, §3, §5, §7; 03.

### 2026-10-16 · CB-2.1 (bổ sung) · Thư mục Agent-Rules + nhánh develop

**Đã làm**: Gom file quy tắc vào `Agent-Rules/` (00_READ_FIRST, 01_PROJECT_RULES ← AGENTS.md cũ, 02_GIT_WORKFLOW ←
§9 Git cũ, 03_PROGRESS ← PROGRESS.md cũ). Root chỉ còn `AGENTS.md` + `CLAUDE.md` dạng "cổng vào" bắt Agent đọc hết
thư mục. Tạo nhánh `develop` từ `main`; hook pre-push chặn cả `main` và `develop`.
**Quyết định**: Luồng `feature → develop → main`: `main` là bản demo, chỉ Cao Thành Duy merge từ `develop` sau khi
kiểm tra (02 §5). Feature squash vào `develop`; `develop` → `main` dùng merge commit để 2 nhánh không lệch.
**Kiểm tra**: hook với ref `main`/`develop` → bị chặn; nhánh `chore/…` → qua.
**Ảnh hưởng Agent-Rules**: tạo thư mục; 01 §0, §9, §10 sửa; 02 mới.

### 2026-10-15 · CB-2.1 (bổ sung) · Trailer demo motion graphics + nút "Xem trailer"

**Đã làm**: Trailer demo 21,8 s (bản ngày + đêm) mô tả đúng 5 chương bằng giao diện động trên nền footage: Giảng dạy
(Instructor soạn & giao bài, con trỏ bấm "Giao"), Tìm hiểu (xe xoay 360°, nhãn bộ phận), Giới thiệu (thẻ F16D/F4D +
số liệu đếm), Thực hành (tuyến đẩy lùi vẽ dần, HUD tốc độ/thời gian, cảnh báo), Xem kết quả (vòng điểm 92, chỉ số,
dấu ĐẠT); có intro/outro và thanh tiến độ 5 chương. Dựng bằng `tools/trailer/{scene.html,render.mjs}`. Hero thêm nút
"Xem trailer" → `TrailerModal` toàn màn hình (đổi bản ngày/đêm, Esc/bấm nền để đóng); nền hero đổi về footage sạch
(`CLEAN=1`). Media: `public/media/videos/trailer/`, `images/trailer/`.
**Quyết định**: Trailer nhiều chữ/bảng nên không làm nền sau tiêu đề hero mà mở riêng. puppeteer-core chỉ cài ở thư
mục tạm khi dựng video, không thêm vào dependency của project.
**Kiểm tra**: xem khung hình từng chương cả 2 bản; trên trang: mở trailer tự phát, khoá cuộn, Esc đóng và mở lại cuộn;
lint/build sạch.
**Ảnh hưởng AGENTS.md**: không.

### 2026-10-15 · CB-2.1 (bổ sung) · Trailer 5 chương

**Đã làm**: Dựng lại cả 2 trailer (ngày + đêm, mỗi bản 15,6 s) theo 5 chương: Giảng dạy → Tìm hiểu → Giới thiệu →
Thực hành → Xem kết quả. Chương cuối có bảng điểm minh hoạ (điểm đếm lên, vi phạm, thời gian). Tiêu đề chương to
hơn; poster mới. Bỏ clip n4 khỏi nguồn.
**Quyết định**: Không có công cụ sinh video AI dùng được ngay (plugin ManyMotions cần tài khoản riêng) → dựng bằng
ffmpeg từ footage thật. Số liệu bảng điểm là minh hoạ, không lấy từ hệ thống.
**Kiểm tra**: xem khung hình 5 chương của cả 2 bản (dấu tiếng Việt, bảng điểm), chạy trên trang; lint/build sạch.
**Ảnh hưởng AGENTS.md**: không.

### 2026-10-15 · CB-2.1 (bổ sung) · Trailer hero ngày/đêm

**Đã làm**: Dựng 2 trailer 1080p bằng ffmpeg từ 9 clip Pexels (`tools/build-hero-trailers.mjs`): ngày 14,6 s / 5,6 MB
(xe kéo, nối towbar, đẩy lùi A320, phối hợp tổ lái), đêm 15,6 s / 4,5 MB (ca đêm, nối towbar, đẩy lùi, mưa, 6 điều
kiện). Có chữ giới thiệu tiếng Việt hiện dần, zoom chậm, chuyển cảnh mờ, chỉnh màu, làm nét, lớp tối sau chữ.
Thay vào `public/media/videos/hero/` (giữ tên file) + poster mới; README ghi nguồn từng clip.
**Quyết định**: Chữ in vào video ở góc trên phải để không đè tiêu đề/thẻ của hero và vẫn dùng được khi chiếu riêng
(slide bảo vệ). Clip nguồn (~105 MB) không đưa vào repo. Không ghi tên BLISS-FOX lên cảnh xe hãng khác.
**Kiểm tra**: xem khung hình từng cảnh (dấu tiếng Việt đúng), chạy trên trang ở cả ngày/đêm; lint/build sạch.
**Ảnh hưởng AGENTS.md**: không.

### 2026-10-15 · CB-2.1 (bổ sung) · Hero dùng video thật

**Đã làm**: Thay cảnh SVG bằng 2 video Pexels (ngày: xe kéo towbar đẩy A320; đêm: đẩy lùi A340 có đèn) qua
`HeroScene`; nút Ngày/Đêm vẫn lan vòng tròn. Chữ hero luôn trắng trên lớp tối, navbar luôn kính tối khi nằm trên
hero. Bỏ dòng "Đồ án tốt nghiệp · 2026" ở hero, xoá `apronScene.ts`. Media gom vào `public/media/{images,videos}/`
kèm `README.md` ghi nguồn/giấy phép; đường dẫn khai báo ở `src/shared/constants/media.ts`.
**Quyết định**: Tự host (demo offline được) thay vì phát từ CDN Pexels. Chỉ phát video đang xem, dừng khi khuất màn
hình; giảm chuyển động → chỉ hiện poster.
**Kiểm tra**: lint/build sạch; chạy `dev:mock`, xem cả ngày/đêm (video đêm phát, video ngày tự dừng).
**Ảnh hưởng AGENTS.md**: §4 (thêm `public/media`, `media.ts`), §8 (hero video).

### 2026-10-15 · CB-2.1 (bổ sung) · Quy tắc nhánh / commit / push

**Đã làm**: Viết AGENTS.md §9 (nhánh, commit, push, PR & merge). Thêm hook `.husky/pre-push` chặn push lên `main`
và chạy lint + typecheck trước khi push.
**Quyết định**: `main` chỉ thay đổi qua PR do Cao Thành Duy merge; tác giả commit là tài khoản GitHub của thành
viên (AI làm hộ thì commit dưới tên người giao việc). Remote hiện chưa có `main` — tạo `main` và bật Branch
protection trên GitHub là việc của chủ repo.
**Kiểm tra**: chạy thử hook với ref `refs/heads/main` → bị chặn; ref nhánh feature → qua lint + typecheck.
**Ảnh hưởng AGENTS.md**: §9 viết lại.

### 2026-10-15 · CB-2.1 (bổ sung) · Navbar kính + nút Ngày/Đêm

**Đã làm**: Navbar thành viên kính "liquid glass" cố định ở đầu trang (kính mờ + viền khúc xạ + vệt phản chiếu),
tự đổi sang kính tối khi nằm trên hero ban đêm. Bỏ hiệu ứng rê chuột (`LiquidReveal`, canvas); thay bằng công tắc
`DayNightToggle` ở chân hero — cảnh đêm lan ra theo vòng tròn từ vị trí nút, chữ hero chuyển trắng.
Link `#id` tự xử lý để chừa chỗ cho navbar cố định.
**Quyết định**: Kính làm bằng CSS thuần (backdrop-filter + box-shadow + mask), không dùng SVG displacement vì chỉ
Chrome hỗ trợ. Trạng thái ngày/đêm đưa lên `LandingPage` để header biết khi nào cần kính tối.
**Kiểm tra**: lint/build sạch; chạy `dev:mock`, bật/tắt đêm, cuộn qua hero (navbar về kính sáng), mobile 375px
không cuộn ngang.
**Ảnh hưởng AGENTS.md**: §8 (hero ngày/đêm bằng nút, quy tắc dùng kính chỉ cho navbar + công tắc, offset cuộn).

### 2026-10-15 · CB-2.1 (bổ sung) · Đổi giao diện Landing sang phong cách "studio sáng"

**Đã làm**

- Giao diện Landing theo bản mẫu Lumora: nền trắng, thẻ mực đen, 1 màu nhấn cam cháy; lưới rem co giãn theo màn
  hình; màn hình chờ đếm 000→100 rồi trượt lên; header trong suốt (trạng thái máy chủ + giờ) + menu toàn màn hình;
  cuộn mượt bằng Lenis; tiêu đề hiện từng dòng / từng chữ, khối hiện dần khi cuộn tới, hover kiểu lò xo.
- Hero (bản đầu, sau đổi sang video): cảnh SVG nhìn từ trên + hiệu ứng lộ
  cảnh ban đêm (đèn tim đường lăn, đèn mép, đèn hàng hải). Thẻ nhỏ lật 3 bước bắt đầu.
- Section mới theo bản mẫu: Giới thiệu (RoutePanel chuyển thành thẻ đen), dải 3 bước "Tải → Đăng nhập → Vào tập",
  Phương tiện (thẻ đen), Điều kiện (6 ô), Chế độ (hàng tô nền khi rê), Con số (đếm theo cuộn), Tải về, footer đen.
- Bỏ `AirfieldLights`, `GetStartedSign`, `Signs`, `shared/hooks/useScrollProgress`. Thêm `shared/hooks/useInView`,
  `formatClock` / `formatLongDate` trong `format.ts`, favicon mới.

**Quyết định**

- Giữ CSS Modules + token, không thêm Tailwind/shadcn: mọi hiệu ứng đều tự viết, thêm Tailwind chỉ tăng cấu hình.
- Spring của bản mẫu (react-spring) thay bằng CSS transition + `cubic-bezier` → không thêm thư viện animation.
- Giữ Be Vietnam Pro thay cho Onest vì Onest không có bộ dấu tiếng Việt (ế, ợ… sẽ rơi sang font khác).
- Lưới rem co giãn chỉ bật trên Landing (`html[data-adaptive]`) để Portal/MUI không bị ảnh hưởng.
- Không làm form "Gửi yêu cầu" như bản mẫu (không có endpoint, form giả là sai). CTA chính là tải Launcher.

**Kiểm tra**: `npm run lint` sạch · `npm run build` qua · chạy `dev:mock`, xem 1440px và 390px (không cuộn ngang),
thử hiệu ứng hero, menu → cuộn tới section, tải dữ liệu Launcher từ Prism.

**Ảnh hưởng AGENTS.md**: §2 (thêm Lenis, ghi chú không dùng Tailwind), §4 (thư mục `hooks/` trong feature), §8 viết
lại toàn bộ (token, lưới rem, chuyển động, theme Portal đổi sang sáng).

**Gợi ý cho người làm tiếp**: Portal (CB-2.3) dùng MUI light theme map từ token mới; không dùng lại màn hình chờ,
Lenis hay `data-adaptive` trong Portal.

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
**Ảnh hưởng Agent-Rules**: không / file 01 §… / 02 đã sửa
**Gợi ý cho người làm tiếp**: …
```
