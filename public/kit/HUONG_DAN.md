# Dựng model xe / thiết bị cho AGVS

Bộ này gồm: `Mooc_hang_mau.blend` (file mẫu đã đúng quy ước), `kiem_tra.py` (kiểm tra rồi xuất GLB), trang này.
Cần Blender 4.4 trở lên (đã thử 5.3). Mở file mẫu xem trước khi làm: mọi điều dưới đây đều có sẵn trong đó.

## 1. Bộ phận

- Mỗi bộ phận là một **Empty** tên `P_<mã>`, vd. `P_cua_trai_truoc`. Mã chỉ gồm chữ thường không dấu, số, gạch dưới, 2–32 ký tự, không trùng.
- Mảnh lưới của bộ phận đặt **làm con** của Empty đó (Ctrl + P → Object, Keep Transform). Mảnh thuộc `P_` gần nhất phía trên nó.
- Bộ phận lồng nhau được tối đa 3 cấp, vd. `P_cua_hong` › `P_cua_trai_truoc`.
- **Gốc của Empty là tâm chuyển động**: bản lề cửa, trục cần, gốc trượt của chốt. Đặt gốc trước khi làm clip.
- Mỗi mảnh có tên riêng (không trùng, không dấu `/`). Đơn vị mét, đầu xe theo trục dọc.

## 2. Tên và loại (Custom Property `agvs`)

Chọn Empty → Object Properties → Custom Properties → **New** → bánh răng → **Type: Python** → Property Name `agvs` → Value:

```
{"name": "Cửa trái trước", "kind": "door"}
```

| kind     | Dùng cho                 | Cần thêm                                                                                            |
| -------- | ------------------------ | --------------------------------------------------------------------------------------------------- |
| `door`   | Cửa, nắp (Mở / Đóng)     | clip                                                                                                |
| `lever`  | Cần, tay gạt (Nâng / Hạ) | clip                                                                                                |
| `pin`    | Chốt (Rút / Cài)         | clip                                                                                                |
| `wheel`  | Bánh xe (Quay / Dừng)    | `"axis": "x"` = trục quay của bánh: `x` ngang xe (thường gặp), `y` đứng, `z` dọc xe; không cần clip |
| `light`  | Đèn (Bật / Tắt)          | tuỳ chọn `"color": "#ffaa00"`                                                                       |
| `group`  | Nhóm nhiều bộ phận       | —                                                                                                   |
| `static` | Bộ phận đứng yên         | —                                                                                                   |

Node gốc của cả xe (không có cha) thêm `agvs` = `{"format": 1, "name": "Tên xe"}`.
Gõ đúng dấu ngoặc kép thẳng `"`, chữ tiếng Việt có dấu được.

## 3. Clip trạng thái (cho door, lever, pin)

- Một **Action** cho mỗi bộ phận, **tên action = mã** (vd. `cua_trai_truoc`).
- Khung **0** = trạng thái đóng / hạ / cài, khung cuối = mở / nâng / rút. Thường khung 0 → 24 (1 giây); thời lượng thật đặt lại trên Portal.
- Chỉ đặt khoá trên Empty `P_<mã>` hoặc mảnh nằm dưới nó.
- Nội suy **tuyến tính**: Dope Sheet → chọn hết khoá → phím **T** → **Linear**. Muốn chuyển động êm thì vẽ êm ngay trong khoá, Portal chạy đều theo clip.
- Portal đặt bộ phận ở mọi mức giữa 0 và 100 %, vd. "mở cửa 50 %" = giữa clip.

## 4. Kiểm tra và xuất

1. Lưu file .blend.
2. Tab **Scripting** → Text → **Open** → `kiem_tra.py` → **Run Script**.
3. Đọc cửa sổ kết quả (đầy đủ ở Text `AGVS_ket_qua`):
   - **✗ Lỗi**: phải sửa, chưa xuất file.
   - **! Cảnh báo**: vẫn tải lên được, nên xem lại.
   - **ĐẠT**: đã có `<tên file>.glb` cạnh file .blend.
4. Portal → Phương tiện → mở xe → **Model** → tải file `.glb` lên → **Lấy cấu trúc từ model**.

Script xuất đúng cài đặt quy ước (glTF Binary, Custom Properties bật, Animation mode Actions, nén Draco, ảnh PNG / JPEG) và kiểm bằng cùng luật với máy chủ: qua script là qua kiểm tra khi tải lên.

Giới hạn: 400.000 tam giác, ảnh tối đa 2048 × 2048, file tối đa 50 MB, 5.000 node.

## Lỗi hay gặp

| Báo                                 | Sửa                                                                    |
| ----------------------------------- | ---------------------------------------------------------------------- |
| mã chỉ gồm chữ thường…              | Đổi tên Empty: bỏ dấu, chữ hoa, gạch ngang                             |
| loại cửa cần clip "x"               | Tạo action tên đúng mã, hoặc đổi tên action cũ                         |
| Clip "x" không trùng mã bộ phận nào | Tên action khác mã: đổi tên action                                     |
| làm động mảnh ngoài bộ phận         | Khoá nằm trên mảnh của bộ phận khác: dời khoá về Empty của bộ phận này |
| khoá đầu ở khung N                  | Kéo khoá đầu về khung 0                                                |
| bánh xe cần agvs.axis               | Thêm `"axis": "x"` vào `agvs`                                          |
| N mảnh chưa thuộc bộ phận nào       | Mảnh chưa làm con của `P_` nào; có thể bỏ qua nếu là phần trang trí    |
| thuộc tính agvs đang là chữ         | Xoá, tạo lại với Type: Python                                          |
