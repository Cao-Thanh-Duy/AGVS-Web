# 02_GIT_WORKFLOW.md — Quy tắc Git AGVS-Web

> Thuộc bộ [`Agent-Rules/`](./00_READ_FIRST.md). Repo: `https://github.com/Cao-Thanh-Duy/AGVS-Web` (private).
> Người duy nhất được merge vào `main`: **Cao Thành Duy**.

## 1. Mô hình nhánh

```
feature/<TASK-ID>-…  ─┐
fix/<TASK-ID>-…      ─┼─ PR (squash) ─▶ develop ─── PR "release" (merge commit) ─▶ main  (bản DEMO)
                      ┘                    ▲                                        │
                    hotfix/<TASK-ID>-… ────┴──────────── PR (squash) ◀─────────────┘
```

| Nhánh                 | Vai trò                                                             | Ai được đưa code vào                                                    |
| --------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `main`                | **Bản demo** — lúc nào cũng chạy được, không lỗi                    | Chỉ **Cao Thành Duy**, chỉ qua PR từ `develop` (hoặc `hotfix/`)         |
| `develop`             | Bản tích hợp — mọi task merge vào đây trước, chạy ổn mới lên `main` | PR từ `feature/`, `fix/`; Cao Thành Duy (hoặc người Duy chỉ định) merge |
| `feature/<TASK-ID>-…` | 1 task = 1 nhánh, tách từ `develop` mới nhất                        | Người làm task                                                          |
| `fix/<TASK-ID>-…`     | Sửa lỗi phát hiện trên `develop`, tách từ `develop`                 | Người sửa                                                               |
| `hotfix/<TASK-ID>-…`  | Lỗi gấp trên `main` (sát buổi demo), tách từ `main`                 | Người sửa; merge vào `main` rồi vào lại `develop`                       |

- **Không ai push thẳng lên `main` hoặc `develop`** (kể cả AI Agent). Hook `.husky/pre-push` chặn cả hai.
- Tên nhánh không dấu, kebab-case, có mã task: `feature/CB-2.2-api-auth`. Task chưa merge thì commit tiếp vào nhánh đó.
- Bắt đầu task:
  ```bash
  git switch develop && git pull
  git switch -c feature/CB-2.2-api-auth
  ```

## 2. Commit

- Định dạng: `<type>(<TASK-ID>): mô tả` — type ∈ feat, fix, refactor, style, docs, chore, test. Mô tả tiếng Việt,
  ngắn, nói việc đã làm. Ví dụ: `feat(1.7): import Excel người dùng`.
- **Tác giả commit là thành viên nhóm, dùng tài khoản GitHub của chính mình** (để GitHub hiện đúng avatar):
  `git config user.name "<Tên>"` + `git config user.email "<id>+<username>@users.noreply.github.com"`.
  AI Agent làm hộ → commit dưới tên người giao việc, **không** để AI làm tác giả hay thêm dòng `Co-Authored-By` của AI.
- Pre-commit tự chạy kiểm tra định dạng. Không `--no-verify`. Repo ép LF; Windows đặt `git config core.autocrlf false`.

## 3. Push

- Chỉ push nhánh của mình: `git push -u origin <nhánh>`. Husky tự cài hook khi `npm install`. Hook chặn `main`/`develop` và chạy
  `npm run lint` + `npm run typecheck`; lỗi thì sửa rồi push lại, không bỏ qua hook.
- Trước khi push: `npm run lint` · `npm run build` sạch, chạy thử `npm run dev:mock`; đã cập nhật [`03_PROGRESS.md`](./03_PROGRESS.md).
- Không `push --force` lên nhánh người khác dùng; dọn lịch sử nhánh của mình thì `--force-with-lease`.
- Không commit `.env.*.local`, token, mật khẩu. `.env.development` / `.env.production` chỉ chứa URL công khai.

## 4. PR vào `develop`

- Push xong → mở PR **base = `develop`** (không phải `main`; nhánh mặc định là `main` nên GitHub chọn sẵn `main` — đổi base sang `develop`, `gh pr create --base develop`). Tiêu đề = dòng commit chính. Mô tả: đã làm gì, cách
  kiểm tra, ảnh chụp màn hình nếu đổi giao diện, "Ảnh hưởng Agent-Rules".
- `develop` thay đổi khi nhánh mình chưa merge → `git pull --rebase origin develop` (hoặc merge `develop` vào nhánh),
  xử lý xung đột ở nhánh mình.
- Merge kiểu **squash** (mỗi task 1 commit trên `develop`), xong xoá nhánh task trên GitHub.
- AI Agent chỉ tạo PR / sửa theo review; **không tự merge** trừ khi Cao Thành Duy bảo rõ trong chat.

## 5. Phát hành `develop` → `main` (chỉ Cao Thành Duy)

`main` là bản đem đi demo nên chỉ lên khi chắc chắn không lỗi:

1. Mọi PR định đưa vào bản demo đã merge vào `develop`; không còn PR dở.
2. Kiểm tra trên `develop`: `npm ci && npm run lint && npm run build` trên `develop` mới nhất; chạy `npm run dev:mock` (hoặc với Backend thật) và đi hết Landing + các trang Portal đã có ở 390px và 1440px; Console trình duyệt 0 lỗi.
3. Cập nhật `03_PROGRESS.md` (bảng trạng thái) + tăng version nếu cần.
4. Mở PR `develop` → `main`, tiêu đề `release: vX.Y.Z — <tóm tắt>`. Merge kiểu **"Create a merge commit"**
   (không squash — để `develop` và `main` không lệch lịch sử).
5. Gắn tag trên `main`: `git tag vX.Y.Z && git push origin vX.Y.Z`.

Hotfix: `hotfix/<TASK-ID>-…` từ `main` → PR vào `main` (Duy merge) → merge `main` vào lại `develop` ngay.

## 6. Bảo vệ nhánh trên GitHub

Settings → Branches → thêm rule cho `main` và `develop`: bắt buộc PR, không cho push thẳng, không cho force-push /
xoá; `main` chỉ Cao Thành Duy merge. Default branch của repo là **`main`** (bản demo, Duy 06/12) — trang repo và người clone thấy bản ổn định.
Hook ở máy chỉ là lớp chặn thứ nhất.
