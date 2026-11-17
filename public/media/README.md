# public/media — ảnh & video tĩnh

Phục vụ nguyên trạng tại `/media/...` (không qua bundler). Đường dẫn dùng trong code khai báo MỘT chỗ ở
`src/shared/constants/media.ts`, không viết chuỗi `/media/...` rải rác trong component.

```
media/
├─ images/<khu-vực>/   # .jpg / .webp / .png (ảnh nền, poster video, ảnh minh hoạ)
└─ videos/<khu-vực>/   # .mp4 (H.264, không tiếng)
```

- `<khu-vực>` = nơi dùng: `hero`, `vehicles`, … Tên file kebab-case, mô tả nội dung (`apron-night.mp4`).
- Video nền nào cũng cần một poster cùng tên trong `images/` (hiện khi video chưa tải / người dùng giảm chuyển động).
- Giữ nhẹ: ảnh ≤ 300 KB, video nền ≤ 7 MB.
- Chỉ dùng media có giấy phép rõ ràng; ghi nguồn vào bảng dưới.

## Logo Launcher — `images/brand/launcher-logo.png`

Logo riêng của AGVS Launcher (ảnh Duy gửi 17/11, tách nền trắng theo khung bo góc), 256 px, góc trong suốt. Cùng file với
`AGVS_Laucher/public/media/images/brand/launcher-logo.png`; đổi logo thì chép đè cả hai. Logo AGVS của hệ thống là SVG trong code
(`SimulationLogo`), không có file ảnh ở đây.

## Nền hero — `videos/hero/apron-{day,night}.mp4`

Footage sạch (không chữ), 15,6 s, 1080p: `CLEAN=1 node tools/build-hero-trailers.mjs <srcDir> <outDir>` — ghép cảnh,
zoom chậm, chuyển cảnh mờ, chỉnh màu, làm nét. Bỏ `CLEAN=1` để ra bản có chữ giới thiệu in vào video.

## Trailer demo — `videos/trailer/trailer-{day,night}.mp4`

21,8 s, 1080p, mở bằng nút "Xem trailer" ở hero. Motion graphics vẽ bằng HTML (`tools/trailer/scene.html`) chồng lên
footage, render bằng `tools/trailer/render.mjs` (Edge headless qua puppeteer-core + ffmpeg):

```
node tools/trailer/render.mjs <day|night> <srcDir> <out.mp4> <thư mục có node_modules/puppeteer-core>
```

Intro AGVS → **01 Giảng dạy** (Instructor soạn & giao bài) → **02 Tìm hiểu** (xe xoay 360°, nhãn bộ phận) →
**03 Giới thiệu** (thẻ F16D / F4D + số liệu) → **04 Thực hành** (tuyến đẩy lùi + HUD + cảnh báo) → **05 Xem kết quả**
(vòng điểm, chỉ số, dấu ĐẠT) → outro "Tải AGVS Launcher". Số liệu trong trailer là minh hoạ. Mở `scene.html` trực tiếp
trên trình duyệt + gọi `render(giây)` trong console để xem từng khung khi sửa.

Poster: khung hình giây 2,2 (hero) / 0,9 (trailer).

## Nguồn footage (tất cả: Pexels License — dùng miễn phí, không bắt buộc ghi nguồn)

| Bản  | Tên nguồn trong script | Clip Pexels                                                                             |
| ---- | ---------------------- | --------------------------------------------------------------------------------------- |
| Ngày | d1                     | https://www.pexels.com/video/person-connecting-a-plane-on-a-truck-9511633/              |
| Ngày | d2                     | https://www.pexels.com/video/commercial-airplane-in-close-up-9511724/                   |
| Ngày | d3                     | https://www.pexels.com/video/towing-airplane-at-airport-11451049/                       |
| Ngày | d4                     | https://www.pexels.com/video/towing-airplane-on-tarmac-11450835/                        |
| Ngày | d5                     | https://www.pexels.com/video/airplane-and-airport-vehicle-on-tarmac-11451050/           |
| Đêm  | n1                     | https://www.pexels.com/video/airbus-a320-ground-crew-at-night-airport-scene-39117898/   |
| Đêm  | n2                     | https://www.pexels.com/video/a-pushback-tractor-pushing-a-plane-at-an-airport-11491951/ |
| Đêm  | n3                     | https://www.pexels.com/video/lufthansa-airplane-at-night-on-wet-tarmac-34218917/        |
