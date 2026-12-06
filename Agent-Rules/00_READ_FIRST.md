# 00_READ_FIRST.md — Bộ quy tắc AGVS-Web

> **AI Agent (Claude Code, Cursor, Copilot, Codex, Gemini…) và thành viên nhóm: ĐỌC HẾT mọi file trong thư mục
> `Agent-Rules/` theo đúng thứ tự dưới đây TRƯỚC khi sửa bất cứ thứ gì.** Không bỏ file nào, không chỉ đọc lướt
> file đầu. Chưa đọc đủ → chưa được viết code, tạo nhánh hay commit.

| Thứ tự | File                                           | Nội dung                                                        |
| ------ | ---------------------------------------------- | --------------------------------------------------------------- |
| 00     | `00_READ_FIRST.md` (file này)                  | mục lục, thứ tự đọc                                             |
| 01     | [`01_PROJECT_RULES.md`](./01_PROJECT_RULES.md) | bối cảnh, công nghệ, kiến trúc, quy ước code, checklist         |
| 02     | [`02_GIT_WORKFLOW.md`](./02_GIT_WORKFLOW.md)   | nhánh `main` / `develop` / `feature`, commit, PR, phát hành     |
| 03     | [`03_PROGRESS.md`](./03_PROGRESS.md)           | tiến độ, việc đang mở, nhật ký (đọc "Đang mở" + 3 mục mới nhất) |

## Luật cứng (tóm tắt — chi tiết ở 01, 02)

1. Làm đúng task ID, trên nhánh `feature/<TASK-ID>-…` tách từ `develop`. **Không push / merge vào `main` hoặc
   `develop`**; `main` là bản demo, chỉ **Cao Thành Duy** merge.
2. Commit dưới tài khoản GitHub của người giao việc (Cao Thành Duy:
   `135357907+Cao-Thanh-Duy@users.noreply.github.com`), không để AI làm tác giả.
3. Xong task: chạy checklist 01 §10 → cập nhật `03_PROGRESS.md` → đổi quy ước thì sửa file quy tắc trong cùng commit.

## Thêm / sửa quy tắc

- File mới đặt số tiếp theo (`04_…md`) và thêm vào bảng trên **và** vào `CLAUDE.md` ở root (dòng `@Agent-Rules/…`).
- Root `AGENTS.md` + `CLAUDE.md` chỉ là cổng vào trỏ về thư mục này — không viết quy tắc ở đó.
