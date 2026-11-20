# public/media — ảnh & video tĩnh

Phục vụ nguyên trạng tại `/media/...` (không qua bundler). Đường dẫn dùng trong code khai báo MỘT chỗ ở
`src/shared/constants/media.ts`, không viết chuỗi `/media/...` rải rác trong component.

```
media/
├─ images/<khu-vực>/   # .jpg / .webp / .png (ảnh nền, poster video, ảnh minh hoạ)
├─ models/             # .glb (model 3D nén Draco, giải nén bằng public/draco/)
└─ videos/<khu-vực>/   # .mp4 (H.264, không tiếng) — hiện chưa dùng
```

- `<khu-vực>` = nơi dùng: `vehicles`, `brand`, … Tên file kebab-case, mô tả nội dung (`f16d-front-34.webp`).
- Video nền nào cũng cần một poster cùng tên trong `images/` (hiện khi video chưa tải / người dùng giảm chuyển động).
- Giữ nhẹ: ảnh ≤ 300 KB, video nền ≤ 7 MB.
- Chỉ dùng media có giấy phép rõ ràng; ghi nguồn vào bảng dưới.

## Logo Launcher — `images/brand/launcher-logo.png`

Logo riêng của AGVS Launcher (ảnh Duy gửi 17/11, tách nền trắng theo khung bo góc), 256 px, góc trong suốt. Cùng file với
`AGVS_Laucher/public/media/images/brand/launcher-logo.png`; đổi logo thì chép đè cả hai. Logo AGVS của hệ thống là SVG trong code
(`SimulationLogo`), không có file ảnh ở đây.

## Ảnh thật 2 xe — `images/vehicles/`

Ảnh đội xe Vietjet (thư mục `AGVS_Material/AGVS_Image/Image_Ref`), đổi sang WebP bằng ffmpeg (chất lượng 80–82, rộng tối đa
1200–1400 px, mỗi ảnh 120–160 KB):

| File                                                                        | Nguồn                                                                                   | Ghi chú                                                    |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `f16d-front-34.webp`, `f16d-front.webp`, `f16d-side.webp`, `f16d-rear.webp` | `05_goc_cheo_phia_truoc`, `01_mat_truoc`, `03_hong_cabin_ben_phai`, `02_mat_sau` (.png) | BLISS-FOX F16D (F1-150), đã tách nền, giữ kênh alpha       |
| `f4d-side.webp`                                                             | `Blissfox.jpg`                                                                          | BLISS-FOX F4D nhìn ngang, còn nền bãi đỗ — đặt trong khung |

```bash
ffmpeg -i 05_goc_cheo_phia_truoc.png -vf "scale='min(1400,iw)':-2" -c:v libwebp -quality 82 -pix_fmt yuva420p f16d-front-34.webp
```

## Model 3D — `models/f16d.glb`, `models/f4d.glb`

Xuất từ chính model trong project Unity (`Assets/_AGVS/Art/Models/Vehicles/<xe>/Src/<xe>.fbx`), vật liệu dựng lại theo file
`.mat` URP (màu, texture màu, kim loại, độ bóng, trong suốt). Texture tối đa 1024 px WebP, mesh nén Draco: F16D 3,5 MB
(~352 nghìn tam giác), F4D 1,8 MB (~202 nghìn). Giải nén Draco bằng `public/draco/` (chép từ `three/examples/jsm/libs/draco/gltf`,
tự host để chạy offline, không gọi CDN).

```bash
# 1. trích vật liệu Unity → JSON
node tools/vehicles-3d/unity-materials.mjs ../AGVS-Simulation/AGVS-Simuation-Unity/Assets/_AGVS/Art/Models/Vehicles/F16D F16D.materials.json
# 2. Blender (4+) xuất GLB: <fbx> <json> <out.glb> [max_texture=1024] [ratio=1.0 — < 1 thì giảm tam giác]
blender -b -P tools/vehicles-3d/build_glb.py -- <Unity>/Vehicles/F16D/Src/F16D.fbx F16D.materials.json public/media/models/f16d.glb 1024 1.0
```

Model Unity đổi (thêm bộ phận, sửa vật liệu) thì chạy lại 2 lệnh trên.
