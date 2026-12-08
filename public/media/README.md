# public/media — ảnh & video tĩnh

Phục vụ nguyên trạng tại `/media/...` (không qua bundler). Đường dẫn dùng trong code khai báo MỘT chỗ ở
`src/shared/constants/media.ts`, không viết chuỗi `/media/...` rải rác trong component.

```
media/
├─ images/<khu-vực>/   # .jpg / .webp / .png (ảnh nền, poster video, ảnh minh hoạ)
├─ models/             # .glb (model 3D nén Draco, giải nén bằng public/draco/)
└─ videos/<khu-vực>/   # .mp4 (H.264, không tiếng) — conditions/: clip 6 điều kiện, scenes/: cảnh kéo đẩy / chở hàng
```

- `<khu-vực>` = nơi dùng: `vehicles`, `brand`, … Tên file kebab-case, mô tả nội dung (`f16d-front-34.webp`).
- Video nền nào cũng cần một poster cùng tên trong `images/` (hiện khi video chưa tải / người dùng giảm chuyển động).
- Giữ nhẹ: ảnh ≤ 300 KB, video nền ≤ 7 MB, clip trong thẻ ≤ 500 KB.
- Chỉ dùng media có giấy phép rõ ràng; ghi nguồn vào bảng dưới.

Đường dẫn trong code luôn đi qua `MEDIA` (`shared/constants/media.ts`), tự gắn `?v=<mã băm nội dung>`: thay file trùng tên thì
đường dẫn đổi theo, Cloudflare / trình duyệt không giữ bản cũ. Không viết thẳng `/media/...` trong component.

## Logo Launcher — `images/brand/launcher-logo.png`

Logo riêng của AGVS Launcher (ảnh Duy gửi 17/11, tách nền trắng theo khung bo góc), 256 px, góc trong suốt. Cùng file với
`AGVS_Laucher/public/media/images/brand/launcher-logo.png`; đổi logo thì chép đè cả hai. Logo AGVS của hệ thống là SVG trong code
(`SimulationLogo`), không có file ảnh ở đây.

## Ảnh 2 xe — `images/vehicles/`

Chụp trong bản mô phỏng Unity (22/11), không dùng ảnh đội xe thật nữa: xe đặt ở cảnh lái thử `Apron_F16D_Drive` / `Apron_F4D_Drive`,
camera riêng chỉ vẽ lớp của xe, nền trong suốt, 3200 × 2400, ánh sáng ban ngày của sân đỗ. Cắt sát xe theo kênh alpha (chừa 2,5 %),
thu về rộng tối đa 1400 px, WebP chất lượng 85 có alpha (40 – 130 KB mỗi ảnh).

| File                                                                             | Góc                                                                                                                                                                                                |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `f16d-front-34.webp`, `f16d-front.webp`, `f16d-side.webp`, `f16d-rear.webp`      | BLISS-FOX F16D: chéo trước, trước, hông, sau                                                                                                                                                       |
| `f4d-front-34.webp`, `f4d-side.webp`                                             | BLISS-FOX F4D: chéo trước, hông                                                                                                                                                                    |
| `towbar-aero-front-34.webp`, `towbar-hydro-front-34.webp`, `dolly-front-34.webp` | Cần kéo AERO 2011067, HYDRO, dolly 5 feet: chéo trước (27/11, batchmode trong cảnh Tìm hiểu thiết bị, camera chỉ vẽ lớp thiết bị; AERO phải tắt SRP Batcher khi chụp, không thì cả cần ra một màu) |

```bash
# tìm khung cắt trên kênh alpha, rồi cắt + chừa lề + xuất WebP có alpha
ffmpeg -loop 1 -t 0.3 -framerate 10 -i xe.png -vf "alphaextract,format=gray,cropdetect=limit=8:round=2:reset=0" -f null -
ffmpeg -i xe.png -vf "crop=W:H:X:Y,pad=W2:H2:PX:PY:color=0x00000000,scale='min(1400,iw)':-2:flags=lanczos" -c:v libwebp -quality 85 -pix_fmt yuva420p xe.webp
```

## Clip 6 điều kiện — `videos/conditions/` + poster `images/conditions/`

Quay trong Unity (22/11) ở cảnh `Apron_F16D_Towing`: camera sau lưng F16D nhìn về mũi A320 ở cửa ống lồng, trượt nhẹ 2,3 m trong 4 s.
3 clip đêm quay lại bằng F4D (08/12, Duy): cảnh Tractor-07, đặt F4D trước mũi A320 stand 20 (ẩn moóc GPU), cùng cách quay, mưa cường độ 1, sương 0,7;
thời tiết đặt bằng `ApronWeatherController.Apply` (ngày / đêm × quang / mưa / sương mù), đèn pha + đèn xoay bật khi đêm, mưa, sương.
Mỗi khung 1280 × 720 ở 24 khung / giây (`Time.captureFramerate`). Ghép bằng ffmpeg: 0,5 s đầu hoà vào cuối nên lặp không giật (3,5 s),
960 × 540 H.264 CRF 25, không tiếng, `+faststart` (230 – 420 KB mỗi clip). Poster = khung giữa clip, WebP 80 (23 – 40 KB).

```bash
ffmpeg -framerate 24 -i f%03d.png -filter_complex "[0]split[a][b];[a]trim=start=0.5,setpts=PTS-STARTPTS[s1];[b]trim=end=0.5,setpts=PTS-STARTPTS[s2];[s1][s2]xfade=transition=fade:duration=0.5:offset=3.0,scale=960:540:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -crf 25 -movflags +faststart -an day-rain.mp4
```

## Cảnh quay kéo đẩy / chở hàng — `videos/scenes/` + `images/scenes/`

Quay trong Unity (22/11) trên vật diễn của trailer Main Menu (`MenuShowreel`, cảnh `MainMenu` + sân đỗ TSN nạp cộng dồn): F4D kéo 3 dolly
chở container LD3 theo tuyến RT-SVC-OUT, F16D đẩy lùi A320 theo PB-01. Mỗi xe 3 cảnh, camera riêng từng cảnh:

| File              | Cảnh                                         |
| ----------------- | -------------------------------------------- |
| `f16d-push-wide`  | Đẩy lùi A320 nhìn ngang toàn cảnh, ngày      |
| `f16d-push-close` | Cận cảnh xe + cần kéo + càng mũi, ngày       |
| `f16d-push-night` | Đẩy lùi ban đêm, nhìn từ trên cao phía trước |
| `f4d-tow-side`    | Đoàn 3 dolly chạy ngang camera, ngày         |
| `f4d-tow-front`   | Camera đứng trên đường, đoàn chạy tới        |
| `f4d-tow-rain`    | Bám sau đoàn dưới mưa                        |

Khung 2560 × 1440 ở 24 khung / giây (`Time.captureFramerate`), 6 s. Ghép bằng ffmpeg: 0,5 s đầu hoà vào cuối (lặp liền, 5,5 s), thu nhỏ
lanczos về 1920 × 1080 (siêu lấy mẫu — cạnh không răng cưa), H.264 CRF 20 `-preset slow -tune film`, không tiếng, `+faststart`.
Poster = khung đầu clip (WebP 85, 1920 px), `*-thumb.webp` 480 px cho danh sách cảnh.

```bash
ffmpeg -framerate 24 -i f%03d.png -filter_complex "[0]split[a][b];[a]trim=start=0.5,setpts=PTS-STARTPTS[s1];[b]trim=end=0.5,setpts=PTS-STARTPTS[s2];[s1][s2]xfade=transition=fade:duration=0.5:offset=5.0,scale=1920:1080:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -crf 20 -profile:v high -tune film -movflags +faststart -an f16d-push-wide.mp4
```

## Clip nền đầu trang — `videos/hero/hero-loop.mp4` + poster `images/hero/hero-loop.webp`

Ghép từ 6 clip của mục Cảnh quay (22/11): mỗi cảnh 2,4 s, chuyển cảnh mờ 0,4 s (đẩy lùi toàn cảnh → F4D chạy ngang → cận cần kéo → đoàn hàng
→ đẩy lùi ban đêm → chở hàng dưới mưa), nối cuối vào đầu để lặp liền, 12 s, 1600 × 900 H.264 CRF 25 (chỉ phát mờ sau tiêu đề, màn ≥ 768 px).

## Ảnh + đoạn phim Hoạt động — `images/activities/`, `videos/activities/`

Ảnh (08/12, Duy: ảnh đẹp hơn, không HUD): render bằng camera riêng trong Unity Play (không chụp màn hình), không UI / chấm mục tiêu /
dải hướng dẫn, tắt quang sai màu / méo ống kính / hạt phim bằng Volume tạm (không sửa profile của cảnh), 2560 × 1600 MSAA 8× rồi thu về
1280 × 800 WebP 86: `tim-hieu-xe` (F4D trong nhà xưởng `F4D_Explore`), `hoc-quy-trinh` (F16D nối cần vào càng mũi A320, Pushback-07),
`luyen-tap` (F4D kéo dolly, Tractor-10), `bai-duoc-giao` (F4D kéo moóc hàng tới xe băng chuyền, Tractor-06).

Đoạn phim dưới 4 thẻ `activities-reel.mp4` (10 s, lặp liền): 4 cảnh × 3 s, camera trượt chậm (F16D + A320 · F4D trước mũi A320 · xe băng
chuyền · F4D kéo dolly), mỗi khung 1920 × 1080 ở 24 khung / giây (`Time.captureFramerate`), nối bằng xfade 0,5 s, 0,5 s đầu hoà vào cuối,
1600 × 900 H.264 CRF 23 (3,4 MB). Poster `activities-reel.webp` = khung giữa cảnh đầu.

## Bản đồ sân đỗ — `images/results/maps/`

Nền cho đường chạy ở W-13 (27/11): mỗi cảnh bài một ảnh nhìn thẳng từ trên xuống, có tàu bay / dolly / vật cản đặt sẵn của bài
(xe người lái và UI ẩn), cộng bản đồ nền `_base.webp`; `apron-maps.json` ghi vùng phủ (toạ độ thế giới Unity, cùng hệ telemetry,
+z lên trên), cỡ ảnh, mã bài → cảnh và điểm xuất phát. 6 px / mét, ~190 KB / ảnh.
Không sửa tay: đổi sân đỗ hoặc thêm / bỏ bài thì chạy `tools/apron-maps/ExportApronMaps.cs` trong Unity Editor (tự nhận diện cảnh, vùng
phủ, điểm xuất phát; xem đầu file) rồi `node tools/apron-maps/build.mjs`.

## Model 3D — `models/f16d.glb`, `models/f4d.glb`

Xuất từ chính model trong project Unity (`Assets/_AGVS/Art/Models/Vehicles/<xe>/Src/<xe>.fbx`), vật liệu dựng lại theo file
`.mat` URP (màu, texture màu + tiling / offset, kim loại, độ bóng, trong suốt, cắt alpha `_AlphaClip` → glTF `alphaMode: MASK`). 08/12: decal kính cửa, lưới mái, decal cảnh báo của F16D trước xuất đục nên phần trong suốt của texture thành màu đen. Texture tối đa 2048 px WebP chất lượng 90, mesh nén Draco lượng tử hoá vị trí 16 / pháp tuyến 12 / UV 14 bit
(22/11, Duy: tăng chất lượng model): F16D 6,4 MB (~352 nghìn tam giác), F4D 2,4 MB (~202 nghìn). Giải nén Draco bằng `public/draco/` (chép từ `three/examples/jsm/libs/draco/gltf`,
tự host để chạy offline, không gọi CDN).

```bash
# 1. trích vật liệu Unity → JSON
node tools/vehicles-3d/unity-materials.mjs ../AGVS-Simulation/AGVS-Simulation-Unity/Assets/_AGVS/Art/Models/Vehicles/F16D F16D.materials.json
# 2. Blender (4+) xuất GLB: <fbx> <json> <out.glb> [max_texture=2048] [ratio=1.0 — < 1 thì giảm tam giác]
blender -b -P tools/vehicles-3d/build_glb.py -- <Unity>/Vehicles/F16D/Src/F16D.fbx F16D.materials.json public/media/models/f16d.glb 2048 1.0
```

Model Unity đổi (thêm bộ phận, sửa vật liệu) thì chạy lại 2 lệnh trên.
